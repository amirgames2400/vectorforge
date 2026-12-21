import type { SanitizeResult } from '@/types';
import { SVG_NAMESPACE, isXlinkHref, parseSvg, serializeSvgElement } from './parse';

const BLOCKED_ELEMENTS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'embed',
  'object',
  'audio',
  'video',
  'canvas',
  'handler',
  'listener',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'frame',
  'frameset',
]);

const URL_ATTRIBUTES = new Set([
  'fill',
  'stroke',
  'filter',
  'clip-path',
  'mask',
  'marker-start',
  'marker-mid',
  'marker-end',
  'cursor',
]);

const SAFE_DATA_IMAGE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,/i;
const UNSAFE_PROTOCOL = /(?:javascript|vbscript|livescript)\s*:/i;

function isSafeHref(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.startsWith('#') || SAFE_DATA_IMAGE.test(trimmed);
}

function externalUrl(value: string): string | null {
  const match = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/i.exec(value);
  if (!match?.[2]) return null;
  const url = match[2].trim();
  if (url.startsWith('#') || SAFE_DATA_IMAGE.test(url)) return null;
  return url;
}

/**
 * Remove executable and external content from an SVG string. The result is safe
 * to hand to an <img> element or a canvas. This is a defense-in-depth step:
 * SVGs are always rendered as images, never injected with innerHTML.
 */
export function sanitizeSvg(source: string): SanitizeResult {
  const { parsed, error } = parseSvg(source);
  if (!parsed) {
    return { ok: false, svg: '', removed: [], error: error ?? 'Invalid SVG.' };
  }

  const removed = new Map<string, number>();
  const note = (label: string) => removed.set(label, (removed.get(label) ?? 0) + 1);
  const { root } = parsed;

  if (root.namespaceURI !== SVG_NAMESPACE) {
    // normalizeSvgSource normally prevents this. If it still happens, re-parse
    // with an injected namespace on the serialized document.
    root.setAttribute('xmlns', SVG_NAMESPACE);
  }

  type StackItem = { element: Element; depth: number };
  const stack: StackItem[] = [{ element: root, depth: 0 }];

  while (stack.length > 0) {
    const item = stack.pop();
    if (!item) break;
    const { element, depth } = item;

    if (depth > 256) {
      element.remove();
      note('deeply nested content');
      continue;
    }

    if (element !== root && element.namespaceURI && element.namespaceURI !== SVG_NAMESPACE) {
      element.remove();
      note('non-SVG element');
      continue;
    }

    if (element !== root && BLOCKED_ELEMENTS.has(element.localName.toLowerCase())) {
      element.remove();
      note(`${element.localName.toLowerCase()} element`);
      continue;
    }

    // Remove event handlers and executable URLs.
    for (const attr of Array.from(element.attributes)) {
      const name = attr.localName.toLowerCase();
      if (name.startsWith('on')) {
        element.removeAttributeNode(attr);
        note(`event handler (${name})`);
        continue;
      }
      if (isXlinkHref(attr.localName) || name === 'src') {
        if (!isSafeHref(attr.value)) {
          element.removeAttributeNode(attr);
          note('external or unsafe reference');
          continue;
        }
      }
      if (UNSAFE_PROTOCOL.test(attr.value)) {
        element.removeAttributeNode(attr);
        note('unsafe URL');
        continue;
      }
      if (URL_ATTRIBUTES.has(name) && externalUrl(attr.value)) {
        element.setAttribute(attr.name, 'none');
        note('external paint reference');
        continue;
      }
      if (name === 'style' || name === 'font') {
        const cleaned = sanitizeCss(attr.value, note);
        if (cleaned !== attr.value) element.setAttribute(attr.name, cleaned);
      }
    }

    if (element.localName.toLowerCase() === 'style') {
      const original = element.textContent ?? '';
      const cleaned = sanitizeCss(original, note);
      if (cleaned !== original) element.textContent = cleaned;
    }

    // Remove processing instructions inside the artwork.
    for (const child of Array.from(element.childNodes)) {
      if (child.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
        element.removeChild(child);
        note('processing instruction');
      }
    }

    for (const child of Array.from(element.children)) {
      stack.push({ element: child, depth: depth + 1 });
    }
  }

  const svg = serializeSvgElement(root);
  const report = Array.from(removed.entries())
    .map(([label, count]) => (count > 1 ? `${label} ×${count}` : label))
    .sort();

  return { ok: true, svg, removed: report };
}

function sanitizeCss(value: string, note: (label: string) => void): string {
  let result = value;
  if (/@import/i.test(result)) {
    result = result.replace(/@import[^;{}]*;?/gi, '');
    note('CSS @import');
  }
  if (/expression\s*\(/i.test(result)) {
    result = result.replace(/expression\s*\(/gi, '(');
    note('CSS expression');
  }
  if (/-moz-binding/i.test(result)) {
    result = result.replace(/-moz-binding[^;{}]*;?/gi, '');
    note('CSS binding');
  }
  if (/behavior\s*:/i.test(result)) {
    result = result.replace(/behavior\s*:[^;{}]*;?/gi, '');
    note('CSS behavior');
  }
  if (UNSAFE_PROTOCOL.test(result)) {
    result = result.replace(UNSAFE_PROTOCOL, '');
    note('unsafe CSS URL');
  }
  result = result.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (match, _quote: string, url: string) => {
    const trimmed = url.trim();
    if (trimmed.startsWith('#') || SAFE_DATA_IMAGE.test(trimmed)) return match;
    note('external CSS reference');
    return 'none';
  });
  return result;
}
