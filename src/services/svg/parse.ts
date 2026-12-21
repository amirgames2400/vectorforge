import type { SvgDimensions } from '@/types';

export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

export interface ParsedSvg {
  doc: Document;
  root: Element;
}

export interface ParseResult {
  parsed: ParsedSvg | null;
  error?: string;
}

/** Add a default SVG namespace when a hand-written file omits it. */
export function normalizeSvgSource(source: string): string {
  const withoutBom = source.replace(/^\uFEFF/, '');
  const match = /<svg\b[^>]*>/i.exec(withoutBom);
  if (!match) return withoutBom;
  const tag = match[0];
  if (/\sxmlns\s*=/i.test(tag)) return withoutBom;
  const patched = tag.replace(/<svg\b/i, `<svg xmlns="${SVG_NAMESPACE}"`);
  return (
    withoutBom.slice(0, match.index) + patched + withoutBom.slice(match.index + tag.length)
  );
}

function cleanParserMessage(raw: string | null | undefined): string {
  if (!raw) return 'The file is not well-formed XML.';
  const compact = raw.replace(/\s+/g, ' ').trim();
  const match = /error on line \d+ at column \d+:\s*(.*?)(?:Below is a rendering|$)/i.exec(compact);
  const message = (match?.[1] ?? compact).trim();
  return message.slice(0, 180) || 'The file is not well-formed XML.';
}

/** Parse SVG text into a DOM. Never renders or executes the markup. */
export function parseSvg(source: string): ParseResult {
  if (!source.trim()) return { parsed: null, error: 'The file is empty.' };

  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(normalizeSvgSource(source), 'image/svg+xml');
  } catch (error) {
    return {
      parsed: null,
      error: `The SVG could not be parsed: ${error instanceof Error ? error.message : 'unknown error'}`,
    };
  }

  const parserError =
    doc.getElementsByTagName('parsererror')[0] ?? doc.querySelector('parsererror');
  if (parserError) {
    return { parsed: null, error: `Malformed SVG: ${cleanParserMessage(parserError.textContent)}` };
  }

  const root = doc.documentElement;
  if (!root) return { parsed: null, error: 'The file has no root element.' };
  if (root.localName.toLowerCase() !== 'svg') {
    return {
      parsed: null,
      error: `The root element must be <svg>, but found <${root.localName}>.`,
    };
  }

  return { parsed: { doc, root }, error: undefined };
}

export function serializeSvgElement(element: Element): string {
  return new XMLSerializer().serializeToString(element);
}

export function getRootAttribute(root: Element, name: string): string | null {
  if (root.hasAttribute(name)) return root.getAttribute(name);
  const lower = name.toLowerCase();
  for (const attr of Array.from(root.attributes)) {
    if (attr.localName.toLowerCase() === lower) return attr.value;
  }
  return null;
}

export function parseLength(value: string | null | undefined): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.endsWith('%')) return null;
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(px)?$/i.exec(trimmed);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export interface ViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
  raw: string;
}

export function parseViewBox(value: string | null | undefined): ViewBox | null {
  if (!value) return null;
  const parts = value
    .trim()
    .split(/[\s,]+/)
    .map((part) => Number(part));
  if (parts.length !== 4) return null;
  const [x, y, width, height] = parts;
  if (
    x === undefined ||
    y === undefined ||
    width === undefined ||
    height === undefined ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }
  return { x, y, width, height, raw: value.trim() };
}

export function getSvgDimensions(source: string): SvgDimensions {
  const fallback: SvgDimensions = {
    width: null,
    height: null,
    widthAttr: null,
    heightAttr: null,
    viewBox: null,
    viewBoxWidth: null,
    viewBoxHeight: null,
    effectiveWidth: 300,
    effectiveHeight: 150,
    hasIntrinsicSize: false,
  };
  const { parsed } = parseSvg(source);
  if (!parsed) return fallback;

  const { root } = parsed;
  const widthAttr = getRootAttribute(root, 'width');
  const heightAttr = getRootAttribute(root, 'height');
  const viewBox = parseViewBox(getRootAttribute(root, 'viewBox'));
  const width = parseLength(widthAttr);
  const height = parseLength(heightAttr);

  let effectiveWidth = width ?? viewBox?.width ?? 300;
  let effectiveHeight = height ?? viewBox?.height ?? 150;

  if (width && !height && viewBox) {
    effectiveHeight = (width / viewBox.width) * viewBox.height;
  } else if (height && !width && viewBox) {
    effectiveWidth = (height / viewBox.height) * viewBox.width;
  }

  return {
    width,
    height,
    widthAttr,
    heightAttr,
    viewBox: viewBox?.raw ?? null,
    viewBoxWidth: viewBox?.width ?? null,
    viewBoxHeight: viewBox?.height ?? null,
    effectiveWidth: Math.max(1, Math.round(effectiveWidth * 1000) / 1000),
    effectiveHeight: Math.max(1, Math.round(effectiveHeight * 1000) / 1000),
    hasIntrinsicSize: Boolean(width && height),
  };
}

/**
 * Give the root explicit dimensions so canvas rasterization is predictable
 * (some browsers rasterize percentage-sized SVGs at 300×150).
 */
export function setRootDimensions(source: string, width: number, height: number): string {
  const { parsed } = parseSvg(source);
  if (!parsed) return source;
  const { root, doc } = parsed;
  root.setAttribute('width', String(Math.max(1, Math.round(width))));
  root.setAttribute('height', String(Math.max(1, Math.round(height))));
  return serializeSvgElement(root) + (doc.doctype ? '' : '');
}

/** Root presentation attributes that must be preserved when converting to a sprite symbol. */
export const SPRITE_ROOT_EXCLUDED_ATTRIBUTES = new Set([
  'xmlns',
  'xmlns:xlink',
  'xmlns:svg',
  'width',
  'height',
  'viewBox',
  'id',
  'x',
  'y',
  'version',
  'baseProfile',
  'role',
  'focusable',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
]);

export function isXlinkHref(name: string): boolean {
  return name === 'href' || name === `${XLINK_NAMESPACE}:href` || name === 'xlink:href';
}
