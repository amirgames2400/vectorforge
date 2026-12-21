import { optimize as svgoOptimize } from 'svgo/browser';
import { baseName, slugifyId, uniqueName } from '@/utils/misc';
import {
  getSvgDimensions,
  parseSvg,
  serializeSvgElement,
  SVG_NAMESPACE,
  SPRITE_ROOT_EXCLUDED_ATTRIBUTES,
} from './parse';
import { sanitizeSvg } from './sanitize';
import { optimizeSvg, presetDefaults } from './optimize';

export interface SpriteIconInput {
  fileId: string;
  name: string;
  id: string;
  title?: string;
  svg: string;
}

export interface SpriteOptions {
  prefix: string;
  addTitles: boolean;
  optimizeIcons: boolean;
  prefixInternalIds: boolean;
  minify: boolean;
}

export const DEFAULT_SPRITE_OPTIONS: SpriteOptions = {
  prefix: '',
  addTitles: false,
  optimizeIcons: false,
  prefixInternalIds: false,
  minify: false,
};

export interface SpriteSymbol {
  fileId: string;
  name: string;
  id: string;
  viewBox: string;
  warnings: string[];
}

export interface SpriteBuildResult {
  sprite: string;
  symbols: SpriteSymbol[];
  warnings: string[];
  error?: string;
}

/** Prefix every internal id and reference in an icon so multiple icons can coexist. */
export function prefixSvgInternalIds(svg: string, prefix: string): string {
  const cleaned = sanitizeSvg(svg);
  if (!cleaned.ok) return svg;
  try {
    return svgoOptimize(cleaned.svg, {
      plugins: [{ name: 'prefixIds', params: { prefix } }],
      js2svg: { pretty: false },
    }).data;
  } catch {
    return cleaned.svg;
  }
}

export function collectSvgIds(svg: string): string[] {
  const { parsed } = parseSvg(svg);
  if (!parsed) return [];
  const ids: string[] = [];
  for (const element of Array.from(parsed.doc.getElementsByTagName('*'))) {
    const id = element.getAttribute('id');
    if (id) ids.push(id);
  }
  return ids;
}

export function findInternalIdCollisions(icons: SpriteIconInput[]): string[] {
  const seen = new Map<string, string[]>();
  for (const icon of icons) {
    for (const id of collectSvgIds(icon.svg)) {
      const owners = seen.get(id) ?? [];
      owners.push(icon.name);
      seen.set(id, owners);
    }
  }
  return Array.from(seen.entries())
    .filter(([, owners]) => owners.length > 1)
    .map(([id]) => id);
}

function stripWhitespaceTextNodes(node: Node): void {
  const skipWhitespace = new Set(['text', 'tspan', 'textPath', 'title', 'desc', 'style']);
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) {
      if (!child.textContent?.trim() && !skipWhitespace.has((node as Element).localName)) {
        node.removeChild(child);
      }
      continue;
    }
    if (child.nodeType === 1) stripWhitespaceTextNodes(child);
  }
}

export function buildSprite(icons: SpriteIconInput[], options: SpriteOptions): SpriteBuildResult {
  const warnings: string[] = [];
  const symbols: SpriteSymbol[] = [];
  const usedIds = new Set<string>();
  const doc = document.implementation.createDocument(SVG_NAMESPACE, 'svg', null);
  const root = doc.documentElement;
  root.setAttribute('xmlns', SVG_NAMESPACE);

  for (const icon of icons) {
    const cleaned = sanitizeSvg(icon.svg);
    if (!cleaned.ok) {
      warnings.push(`${icon.name}: ${cleaned.error ?? 'invalid SVG'}`);
      continue;
    }

    let source = cleaned.svg;
    if (options.optimizeIcons) {
      const optimized = optimizeSvg(source, presetDefaults('balanced'));
      if (optimized.error) warnings.push(`${icon.name}: optimization failed; using the original.`);
      else source = optimized.data;
    }

    const rawId = `${options.prefix}${icon.id}`.trim();
    const candidateId = slugifyId(rawId, 'icon');
    const id = uniqueName(candidateId, usedIds);
    if (id !== rawId) {
      warnings.push(`${icon.name}: id “${rawId}” was adjusted to “${id}”.`);
    }
    usedIds.add(id);

    if (options.prefixInternalIds) {
      source = prefixSvgInternalIds(source, id);
    }

    const parsed = parseSvg(source);
    if (!parsed.parsed) {
      warnings.push(`${icon.name}: ${parsed.error ?? 'invalid SVG'}`);
      continue;
    }

    const { root: sourceRoot } = parsed.parsed;
    const dimensions = getSvgDimensions(source);
    let viewBox = sourceRoot.getAttribute('viewBox')?.trim() ?? '';
    if (!viewBox) {
      viewBox = `0 0 ${dimensions.effectiveWidth} ${dimensions.effectiveHeight}`;
      if (!dimensions.hasIntrinsicSize) {
        warnings.push(
          `${icon.name}: no viewBox or absolute dimensions found; used ${viewBox}.`,
        );
      }
    }

    const symbol = doc.createElementNS(SVG_NAMESPACE, 'symbol');
    symbol.setAttribute('id', id);
    symbol.setAttribute('viewBox', viewBox);

    for (const attr of Array.from(sourceRoot.attributes)) {
      if (SPRITE_ROOT_EXCLUDED_ATTRIBUTES.has(attr.name)) continue;
      if (attr.name === 'xmlns' || attr.name.startsWith('xmlns:')) continue;
      symbol.setAttribute(attr.name, attr.value);
    }

    if (options.addTitles) {
      const title = doc.createElementNS(SVG_NAMESPACE, 'title');
      title.textContent = icon.title?.trim() || baseName(icon.name);
      symbol.appendChild(title);
    }

    for (const child of Array.from(sourceRoot.childNodes)) {
      if (child.nodeType === 1) {
        const localName = (child as Element).localName.toLowerCase();
        if (localName === 'title' || localName === 'desc' || localName === 'metadata') continue;
      }
      if (child.nodeType === 3 && !child.textContent?.trim()) continue;
      symbol.appendChild(doc.importNode(child, true));
    }

    if (options.minify) stripWhitespaceTextNodes(symbol);
    root.appendChild(symbol);
    symbols.push({ fileId: icon.fileId, name: icon.name, id, viewBox, warnings: [] });
  }

  if (symbols.length === 0) {
    return {
      sprite: '',
      symbols,
      warnings,
      error: 'No valid icons were available to build the sprite.',
    };
  }

  // The root already declares the SVG namespace, so drop the redundant
  // xmlns attribute XMLSerializer adds to every <symbol>.
  const withoutRedundantXmlns = (markup: string) =>
    markup.replace(
      new RegExp(`(<symbol\\b[^>]*?)\\s+xmlns="${SVG_NAMESPACE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g'),
      '$1',
    );

  let sprite: string;
  if (options.minify) {
    sprite = withoutRedundantXmlns(serializeSvgElement(root));
  } else {
    const symbolMarkup = Array.from(root.children)
      .map((symbol) => `  ${withoutRedundantXmlns(serializeSvgElement(symbol))}`)
      .join('\n');
    sprite = `<svg xmlns="${SVG_NAMESPACE}">\n${symbolMarkup}\n</svg>\n`;
  }

  return { sprite, symbols, warnings };
}

/** Build a preview sheet showing every symbol in a grid. */
export function buildSpritePreview(symbols: SpriteSymbol[], sprite: string): string {
  if (symbols.length === 0) return '';
  const { parsed } = parseSvg(sprite);
  if (!parsed) return '';
  const columns = Math.min(6, Math.max(1, Math.ceil(Math.sqrt(symbols.length))));
  const rows = Math.ceil(symbols.length / columns);
  const cell = 56;
  const iconSize = 32;
  const padding = 12;
  const width = columns * cell;
  const height = rows * cell;

  const symbolMarkup = Array.from(parsed.root.children)
    .map((child) => serializeSvgElement(child))
    .join('');
  const uses = symbols
    .map((symbol, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = column * cell + (cell - iconSize) / 2;
      const y = row * cell + (cell - iconSize) / 2;
      return `<use href="#${symbol.id}" x="${x}" y="${y}" width="${iconSize}" height="${iconSize}" />`;
    })
    .join('');

  return `<svg xmlns="${SVG_NAMESPACE}" width="${width + padding * 2}" height="${
    height + padding * 2
  }" viewBox="${-padding} ${-padding} ${width + padding * 2} ${height + padding * 2}">${symbolMarkup}${uses}</svg>`;
}

export interface SpriteUsage {
  html: string;
  react: string;
  css: string;
}

export function buildSpriteUsage(symbols: SpriteSymbol[], filename = 'sprite.svg'): SpriteUsage {
  const first = symbols[0]?.id ?? 'icon-name';
  const allIds = symbols.map((symbol) => `  ${symbol.id}`).join('\n');
  const html = `<!-- 1. Save the sprite as ${filename} and host it on the same origin -->
<svg width="24" height="24" aria-hidden="true">
  <use href="${filename}#${first}"></use>
</svg>

<!-- Available symbol ids -->
<!--
${allIds}
-->`;

  const react = `// Save the sprite in /public/sprite.svg
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} aria-hidden="true">
      <use href={\`/sprite.svg#\${name}\`} />
    </svg>
  );
}

<Icon name="${first}" />`;

  const css = `.icon {
  width: 1.5rem;
  height: 1.5rem;
  display: inline-block;
  vertical-align: middle;
  fill: currentColor;
}`;

  return { html, react, css };
}
