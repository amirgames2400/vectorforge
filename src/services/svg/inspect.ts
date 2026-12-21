import type { SvgDimensions } from '@/types';
import { getSvgDimensions, parseSvg, SVG_NAMESPACE } from './parse';
import { sanitizeSvg } from './sanitize';

export interface StructureNode {
  tag: string;
  id?: string;
  classes?: string[];
  attrs: { name: string; value: string }[];
  text?: string;
  children: StructureNode[];
  truncated?: boolean;
}

export interface ExternalRef {
  element: string;
  attribute: string;
  value: string;
}

export interface SvgAnalysis {
  bytes: number;
  lines: number;
  dimensions: SvgDimensions;
  sanitizedSvg: string;
  removed: string[];
  elementCount: number;
  maxDepth: number;
  counts: { tag: string; count: number }[];
  major: {
    paths: number;
    groups: number;
    shapes: number;
    text: number;
    images: number;
    defs: number;
    gradients: number;
    uses: number;
    styles: number;
    symbols: number;
    filters: number;
    masks: number;
    clips: number;
  };
  ids: { value: string; tag: string }[];
  duplicateIds: string[];
  classes: { name: string; count: number }[];
  styleElements: number;
  inlineStyleAttrs: number;
  externalRefs: ExternalRef[];
  tree: StructureNode[];
  treeTruncated: boolean;
  hasTitle: boolean;
  titleText: string;
  hasDesc: boolean;
  role: string | null;
  ariaLabel: string | null;
  ariaLabelledBy: string | null;
  ariaHidden: string | null;
}

export interface AuditItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

const SHAPE_TAGS = new Set(['rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);

const TREE_NODE_LIMIT = 2500;
const TREE_DEPTH_LIMIT = 24;
const ATTR_PREVIEW_LIMIT = 90;

function truncate(value: string, max: number): string {
  const compact = value.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max - 1)}…` : compact;
}

function scanExternalRefs(root: Element): ExternalRef[] {
  const refs: ExternalRef[] = [];
  const elements = [root, ...Array.from(root.getElementsByTagName('*'))];
  const seen = new Set<Element>();
  for (const element of elements) {
    if (seen.has(element)) continue;
    seen.add(element);
    const tag = element.localName.toLowerCase();
    for (const attr of Array.from(element.attributes)) {
      const name = attr.localName.toLowerCase();
      const value = attr.value.trim();
      if (name === 'href' || name === 'src') {
        const safe = value.startsWith('#') || /^data:image\//i.test(value);
        if (value && !safe) {
          refs.push({ element: tag, attribute: attr.name, value: truncate(value, 120) });
        }
      } else if (/url\(\s*['"]?(?!#|data:image\/)/i.test(value)) {
        refs.push({ element: tag, attribute: attr.name, value: truncate(value, 120) });
      } else if (tag === 'style' && /@import/i.test(attr.value)) {
        refs.push({ element: tag, attribute: attr.name, value: '@import' });
      }
    }
    if (tag === 'style') {
      const css = element.textContent ?? '';
      if (/@import\s+/i.test(css)) {
        refs.push({ element: 'style', attribute: 'text', value: '@import rule' });
      }
      for (const match of css.matchAll(/url\(\s*['"]?([^)'"]+)/gi)) {
        const url = (match[1] ?? '').trim();
        if (url && !url.startsWith('#') && !/^data:image\//i.test(url)) {
          refs.push({ element: 'style', attribute: 'text', value: truncate(url, 120) });
        }
      }
    }
  }
  return refs.slice(0, 20);
}

export function analyzeSvg(raw: string): { analysis: SvgAnalysis | null; error?: string } {
  const clean = sanitizeSvg(raw);
  if (!clean.ok) return { analysis: null, error: clean.error ?? 'Invalid SVG.' };
  const sanitized = parseSvg(clean.svg);
  if (!sanitized.parsed) return { analysis: null, error: sanitized.error ?? 'Invalid SVG.' };
  const { root } = sanitized.parsed;

  const original = parseSvg(raw);
  const externalRefs = original?.parsed ? scanExternalRefs(original.parsed.root) : [];

  const dimensions = getSvgDimensions(clean.svg);
  const allElements = Array.from(root.getElementsByTagName('*'));
  const descendants = allElements.filter((element) => element !== root);

  const countsMap = new Map<string, number>();
  let maxDepth = 0;
  let styleElements = 0;
  let inlineStyleAttrs = 0;
  const idList: { value: string; tag: string }[] = [];
  const classCounts = new Map<string, number>();

  for (const element of allElements) {
    const tag = element.localName.toLowerCase();
    if (tag === 'style') styleElements += 1;
    if (element.hasAttribute('style')) inlineStyleAttrs += 1;
  }

  for (const element of descendants) {
    const tag = element.localName.toLowerCase();
    countsMap.set(tag, (countsMap.get(tag) ?? 0) + 1);
    const id = element.getAttribute('id');
    if (id) idList.push({ value: id, tag });
    const classAttr = element.getAttribute('class');
    if (classAttr) {
      for (const name of classAttr.split(/\s+/).filter(Boolean)) {
        classCounts.set(name, (classCounts.get(name) ?? 0) + 1);
      }
    }
  }
  const rootId = root.getAttribute('id');
  if (rootId) idList.unshift({ value: rootId, tag: 'svg' });

  const idCount = new Map<string, number>();
  for (const entry of idList) idCount.set(entry.value, (idCount.get(entry.value) ?? 0) + 1);
  const duplicateIds = Array.from(idCount.entries())
    .filter(([, count]) => count > 1)
    .map(([value]) => value);

  // Build a pruned, readable structure tree.
  let treeNodeCount = 0;
  let treeTruncated = false;
  const buildNode = (element: Element, depth: number): StructureNode => {
    maxDepth = Math.max(maxDepth, depth);
    treeNodeCount += 1;
    if (treeNodeCount > TREE_NODE_LIMIT || depth > TREE_DEPTH_LIMIT) {
      treeTruncated = true;
      return { tag: element.localName, attrs: [], children: [], truncated: true };
    }
    const attrs: { name: string; value: string }[] = [];
    for (const attr of Array.from(element.attributes)) {
      attrs.push({ name: attr.name, value: truncate(attr.value, ATTR_PREVIEW_LIMIT) });
    }
    const id = element.getAttribute('id') ?? undefined;
    const classes = element.getAttribute('class')?.split(/\s+/).filter(Boolean);
    const tag = element.localName;
    const textPreviewEligible = ['text', 'tspan', 'title', 'desc', 'style'].includes(
      tag.toLowerCase(),
    );
    const rawText = textPreviewEligible ? (element.textContent ?? '').trim() : '';
    const children: StructureNode[] = [];
    for (const child of Array.from(element.children)) {
      if (child.namespaceURI && child.namespaceURI !== SVG_NAMESPACE) continue;
      children.push(buildNode(child, depth + 1));
      if (treeNodeCount > TREE_NODE_LIMIT) {
        treeTruncated = true;
        break;
      }
    }
    return {
      tag,
      id,
      classes: classes && classes.length > 0 ? classes : undefined,
      attrs,
      text: rawText ? truncate(rawText, 70) : undefined,
      children,
    };
  };

  const tree = Array.from(root.children).map((child) => buildNode(child, 1));

  const tagCount = (tag: string) => countsMap.get(tag) ?? 0;
  const shapes = Array.from(SHAPE_TAGS).reduce((sum, tag) => sum + tagCount(tag), 0);
  const gradients = tagCount('lineargradient') + tagCount('radialgradient');
  const titleElement = Array.from(root.children).find(
    (child) => child.localName.toLowerCase() === 'title',
  );
  const titleText = (titleElement?.textContent ?? '').trim();
  const hasDesc = Boolean(
    Array.from(root.children).some((child) => child.localName.toLowerCase() === 'desc') ||
      root.getElementsByTagName('desc').length > 0,
  );

  const analysis: SvgAnalysis = {
    bytes: new TextEncoder().encode(raw).length,
    lines: raw.split(/\r\n|\r|\n/).length,
    dimensions,
    sanitizedSvg: clean.svg,
    removed: clean.removed,
    elementCount: descendants.length,
    maxDepth,
    counts: Array.from(countsMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)),
    major: {
      paths: tagCount('path'),
      groups: tagCount('g'),
      shapes,
      text: tagCount('text'),
      images: tagCount('image'),
      defs: tagCount('defs'),
      gradients,
      uses: tagCount('use'),
      styles: tagCount('style'),
      symbols: tagCount('symbol'),
      filters: tagCount('filter'),
      masks: tagCount('mask'),
      clips: tagCount('clippath'),
    },
    ids: idList,
    duplicateIds,
    classes: Array.from(classCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    styleElements,
    inlineStyleAttrs,
    externalRefs,
    tree,
    treeTruncated,
    hasTitle: titleText.length > 0,
    titleText: truncate(titleText, 140),
    hasDesc,
    role: root.getAttribute('role'),
    ariaLabel: root.getAttribute('aria-label'),
    ariaLabelledBy: root.getAttribute('aria-labelledby'),
    ariaHidden: root.getAttribute('aria-hidden'),
  };

  return { analysis };
}

export function auditAccessibility(analysis: SvgAnalysis): AuditItem[] {
  const items: AuditItem[] = [];

  items.push(
    analysis.hasTitle
      ? { id: 'title', label: 'Accessible name', status: 'pass', detail: `Title: “${analysis.titleText}”` }
      : {
          id: 'title',
          label: 'Accessible name',
          status: 'fail',
          detail: 'Add a <title> element as the first child of <svg>.',
        },
  );

  items.push(
    analysis.hasDesc || analysis.ariaLabel || analysis.ariaLabelledBy
      ? {
          id: 'description',
          label: 'Description',
          status: 'pass',
          detail: analysis.hasDesc
            ? 'A <desc> element is present.'
            : 'An ARIA label or aria-labelledby attribute is present.',
        }
      : {
          id: 'description',
          label: 'Description',
          status: 'warn',
          detail: 'Add a <desc> or aria-label to explain complex artwork.',
        },
  );

  items.push(
    analysis.dimensions.viewBox
      ? { id: 'viewbox', label: 'viewBox', status: 'pass', detail: `viewBox="${analysis.dimensions.viewBox}"` }
      : {
          id: 'viewbox',
          label: 'viewBox',
          status: 'fail',
          detail: 'Add a viewBox so the SVG scales without clipping.',
        },
  );

  items.push(
    analysis.dimensions.hasIntrinsicSize
      ? {
          id: 'dimensions',
          label: 'Intrinsic dimensions',
          status: 'pass',
          detail: `width="${analysis.dimensions.widthAttr}" height="${analysis.dimensions.heightAttr}"`,
        }
      : {
          id: 'dimensions',
          label: 'Intrinsic dimensions',
          status: 'warn',
          detail: 'Set numeric width and height attributes to avoid layout shifts in <img> tags.',
        },
  );

  items.push(
    analysis.duplicateIds.length === 0
      ? { id: 'ids', label: 'Unique IDs', status: 'pass', detail: 'No duplicate id attributes were found.' }
      : {
          id: 'ids',
          label: 'Unique IDs',
          status: 'fail',
          detail: `Duplicate ids: ${analysis.duplicateIds.join(', ')}.`,
        },
  );

  items.push(
    analysis.removed.length === 0
      ? { id: 'unsafe', label: 'No executable content', status: 'pass', detail: 'No scripts, event handlers, or unsafe URLs were found.' }
      : {
          id: 'unsafe',
          label: 'No executable content',
          status: 'fail',
          detail: `Unsafe content is stripped before rendering: ${analysis.removed.join(', ')}.`,
        },
  );

  items.push(
    analysis.externalRefs.length === 0
      ? { id: 'external', label: 'Self-contained', status: 'pass', detail: 'No external references were found.' }
      : {
          id: 'external',
          label: 'Self-contained',
          status: 'warn',
          detail: `${analysis.externalRefs.length} external reference(s) will not load when the SVG is used offline.`,
        },
  );

  const hasInlineLabelling = analysis.role === 'img' || analysis.ariaHidden === 'true' || Boolean(analysis.ariaLabel);
  items.push(
    hasInlineLabelling
      ? { id: 'role', label: 'Inline usage', status: 'pass', detail: 'The root element declares an explicit role or ARIA label.' }
      : {
          id: 'role',
          label: 'Inline usage',
          status: 'warn',
          detail: 'When inlining in HTML, add role="img" with aria-labelledby, or aria-hidden="true" if decorative.',
        },
  );

  return items;
}

export function buildStructureReport(analysis: SvgAnalysis): string {
  return `${JSON.stringify(
    {
      generator: 'VectorForge',
      bytes: analysis.bytes,
      viewBox: analysis.dimensions.viewBox,
      dimensions: {
        width: analysis.dimensions.effectiveWidth,
        height: analysis.dimensions.effectiveHeight,
      },
      elementCount: analysis.elementCount,
      maxDepth: analysis.maxDepth,
      elements: analysis.counts,
      ids: analysis.ids,
      classes: analysis.classes,
      embeddedStyles: {
        styleElements: analysis.styleElements,
        inlineStyleAttributes: analysis.inlineStyleAttrs,
      },
      externalReferences: analysis.externalRefs,
      removedUnsafeContent: analysis.removed,
      tree: analysis.tree,
    },
    null,
    2,
  )}\n`;
}
