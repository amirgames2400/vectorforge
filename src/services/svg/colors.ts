import type { ColorEntry } from '@/types';
import { parseSvg, serializeSvgElement } from './parse';

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** CSS Color Module Level 4 named colors. */
const NAMED_COLORS: Record<string, string> = {
  aliceblue: '#f0f8ff',
  antiquewhite: '#faebd7',
  aqua: '#00ffff',
  aquamarine: '#7fffd4',
  azure: '#f0ffff',
  beige: '#f5f5dc',
  bisque: '#ffe4c4',
  black: '#000000',
  blanchedalmond: '#ffebcd',
  blue: '#0000ff',
  blueviolet: '#8a2be2',
  brown: '#a52a2a',
  burlywood: '#deb887',
  cadetblue: '#5f9ea0',
  chartreuse: '#7fff00',
  chocolate: '#d2691e',
  coral: '#ff7f50',
  cornflowerblue: '#6495ed',
  cornsilk: '#fff8dc',
  crimson: '#dc143c',
  cyan: '#00ffff',
  darkblue: '#00008b',
  darkcyan: '#008b8b',
  darkgoldenrod: '#b8860b',
  darkgray: '#a9a9a9',
  darkgreen: '#006400',
  darkgrey: '#a9a9a9',
  darkkhaki: '#bdb76b',
  darkmagenta: '#8b008b',
  darkolivegreen: '#556b2f',
  darkorange: '#ff8c00',
  darkorchid: '#9932cc',
  darkred: '#8b0000',
  darksalmon: '#e9967a',
  darkseagreen: '#8fbc8f',
  darkslateblue: '#483d8b',
  darkslategray: '#2f4f4f',
  darkslategrey: '#2f4f4f',
  darkturquoise: '#00ced1',
  darkviolet: '#9400d3',
  deeppink: '#ff1493',
  deepskyblue: '#00bfff',
  dimgray: '#696969',
  dimgrey: '#696969',
  dodgerblue: '#1e90ff',
  firebrick: '#b22222',
  floralwhite: '#fffaf0',
  forestgreen: '#228b22',
  fuchsia: '#ff00ff',
  gainsboro: '#dcdcdc',
  ghostwhite: '#f8f8ff',
  gold: '#ffd700',
  goldenrod: '#daa520',
  gray: '#808080',
  green: '#008000',
  greenyellow: '#adff2f',
  grey: '#808080',
  honeydew: '#f0fff0',
  hotpink: '#ff69b4',
  indianred: '#cd5c5c',
  indigo: '#4b0082',
  ivory: '#fffff0',
  khaki: '#f0e68c',
  lavender: '#e6e6fa',
  lavenderblush: '#fff0f5',
  lawngreen: '#7cfc00',
  lemonchiffon: '#fffacd',
  lightblue: '#add8e6',
  lightcoral: '#f08080',
  lightcyan: '#e0ffff',
  lightgoldenrodyellow: '#fafad2',
  lightgray: '#d3d3d3',
  lightgreen: '#90ee90',
  lightgrey: '#d3d3d3',
  lightpink: '#ffb6c1',
  lightsalmon: '#ffa07a',
  lightseagreen: '#20b2aa',
  lightskyblue: '#87cefa',
  lightslategray: '#778899',
  lightslategrey: '#778899',
  lightsteelblue: '#b0c4de',
  lightyellow: '#ffffe0',
  lime: '#00ff00',
  limegreen: '#32cd32',
  linen: '#faf0e6',
  magenta: '#ff00ff',
  maroon: '#800000',
  mediumaquamarine: '#66cdaa',
  mediumblue: '#0000cd',
  mediumorchid: '#ba55d3',
  mediumpurple: '#9370db',
  mediumseagreen: '#3cb371',
  mediumslateblue: '#7b68ee',
  mediumspringgreen: '#00fa9a',
  mediumturquoise: '#48d1cc',
  mediumvioletred: '#c71585',
  midnightblue: '#191970',
  mintcream: '#f5fffa',
  mistyrose: '#ffe4e1',
  moccasin: '#ffe4b5',
  navajowhite: '#ffdead',
  navy: '#000080',
  oldlace: '#fdf5e6',
  olive: '#808000',
  olivedrab: '#6b8e23',
  orange: '#ffa500',
  orangered: '#ff4500',
  orchid: '#da70d6',
  palegoldenrod: '#eee8aa',
  palegreen: '#98fb98',
  paleturquoise: '#afeeee',
  palevioletred: '#db7093',
  papayawhip: '#ffefd5',
  peachpuff: '#ffdab9',
  peru: '#cd853f',
  pink: '#ffc0cb',
  plum: '#dda0dd',
  powderblue: '#b0e0e6',
  purple: '#800080',
  rebeccapurple: '#663399',
  red: '#ff0000',
  rosybrown: '#bc8f8f',
  royalblue: '#4169e1',
  saddlebrown: '#8b4513',
  salmon: '#fa8072',
  sandybrown: '#f4a460',
  seagreen: '#2e8b57',
  seashell: '#fff5ee',
  sienna: '#a0522d',
  silver: '#c0c0c0',
  skyblue: '#87ceeb',
  slateblue: '#6a5acd',
  slategray: '#708090',
  slategrey: '#708090',
  snow: '#fffafa',
  springgreen: '#00ff7f',
  steelblue: '#4682b4',
  tan: '#d2b48c',
  teal: '#008080',
  thistle: '#d8bfd8',
  tomato: '#ff6347',
  turquoise: '#40e0d0',
  violet: '#ee82ee',
  wheat: '#f5deb3',
  white: '#ffffff',
  whitesmoke: '#f5f5f5',
  yellow: '#ffff00',
  yellowgreen: '#9acd32',
};

const COLOR_ATTRIBUTES = new Set([
  'fill',
  'stroke',
  'color',
  'stop-color',
  'flood-color',
  'lighting-color',
  'solid-color',
]);

const COLOR_PROPERTIES = new Set([
  'color',
  'fill',
  'stroke',
  'stop-color',
  'flood-color',
  'lighting-color',
  'background',
  'background-color',
  'border',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline',
  'outline-color',
  'text-decoration-color',
  'text-shadow',
  'box-shadow',
  'caret-color',
  'column-rule-color',
  'accent-color',
  '-webkit-text-fill-color',
  '-webkit-text-stroke-color',
]);

const COLOR_TOKEN_RE =
  /url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|hsla?\([^()]*\)|\b[a-zA-Z]{3,20}\b/g;

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function clampAlpha(value: number): number {
  return Math.min(1, Math.max(0, Math.round(value * 1000) / 1000));
}

function parseHex(value: string): Rgba | null {
  const hex = value.slice(1);
  if (![3, 4, 6, 8].includes(hex.length)) return null;
  if (!/^[0-9a-f]+$/i.test(hex)) return null;
  const expanded =
    hex.length <= 4
      ? hex
          .split('')
          .map((char) => char + char)
          .join('')
      : hex;
  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  const a = expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a: clampAlpha(a) };
}

function parseAlphaToken(token: string | undefined): number {
  if (!token) return 1;
  const trimmed = token.trim();
  if (!trimmed) return 1;
  if (trimmed.endsWith('%')) return clampAlpha(Number.parseFloat(trimmed) / 100);
  return clampAlpha(Number.parseFloat(trimmed));
}

function parseRgbFunction(value: string): Rgba | null {
  const open = value.indexOf('(');
  const close = value.lastIndexOf(')');
  if (open === -1 || close === -1 || close <= open) return null;
  const inner = value.slice(open + 1, close).trim();
  const slashParts = inner.split('/');
  const main = slashParts[0] ?? '';
  let alphaToken = slashParts[1]?.trim();
  let parts = main.trim().split(/[\s,]+/).filter(Boolean);

  if (!alphaToken && parts.length === 4) {
    alphaToken = parts[3];
    parts = parts.slice(0, 3);
  }
  if (parts.length < 3) return null;

  const channels = parts.slice(0, 3).map((part) => {
    if (part.endsWith('%')) return clampByte((Number.parseFloat(part) / 100) * 255);
    return clampByte(Number.parseFloat(part));
  });
  if (channels.some((channel) => !Number.isFinite(channel))) return null;
  return {
    r: channels[0] ?? 0,
    g: channels[1] ?? 0,
    b: channels[2] ?? 0,
    a: parseAlphaToken(alphaToken),
  };
}

function hueToRgb(p: number, q: number, t: number): number {
  let value = t;
  if (value < 0) value += 1;
  if (value > 1) value -= 1;
  if (value < 1 / 6) return p + (q - p) * 6 * value;
  if (value < 1 / 2) return q;
  if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
  return p;
}

export function hslToRgb(h: number, s: number, l: number, a = 1): Rgba {
  const hue = ((h % 360) + 360) % 360 / 360;
  const sat = Math.min(1, Math.max(0, s / 100));
  const light = Math.min(1, Math.max(0, l / 100));
  if (sat === 0) {
    const channel = clampByte(light * 255);
    return { r: channel, g: channel, b: channel, a: clampAlpha(a) };
  }
  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;
  return {
    r: clampByte(hueToRgb(p, q, hue + 1 / 3) * 255),
    g: clampByte(hueToRgb(p, q, hue) * 255),
    b: clampByte(hueToRgb(p, q, hue - 1 / 3) * 255),
    a: clampAlpha(a),
  };
}

export function rgbToHsl(color: Rgba): { h: number; s: number; l: number } {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / delta) % 6;
        break;
      case g:
        h = (b - r) / delta + 2;
        break;
      default:
        h = (r - g) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function parseHslFunction(value: string): Rgba | null {
  const open = value.indexOf('(');
  const close = value.lastIndexOf(')');
  if (open === -1 || close === -1 || close <= open) return null;
  const inner = value.slice(open + 1, close).trim();
  const slashParts = inner.split('/');
  const main = slashParts[0] ?? '';
  let alphaToken = slashParts[1]?.trim();
  let parts = main.trim().split(/[\s,]+/).filter(Boolean);
  if (!alphaToken && parts.length === 4) {
    alphaToken = parts[3];
    parts = parts.slice(0, 3);
  }
  if (parts.length < 3) return null;
  const huePart = parts[0] ?? '0';
  const satPart = parts[1] ?? '0%';
  const lightPart = parts[2] ?? '0%';

  let hue = Number.parseFloat(huePart);
  if (huePart.endsWith('turn')) hue *= 360;
  else if (huePart.endsWith('rad')) hue = (hue * 180) / Math.PI;
  else if (huePart.endsWith('grad')) hue *= 0.9;
  if (!Number.isFinite(hue)) return null;

  const sat = satPart.endsWith('%')
    ? Number.parseFloat(satPart)
    : Number.parseFloat(satPart) * 100;
  const light = lightPart.endsWith('%')
    ? Number.parseFloat(lightPart)
    : Number.parseFloat(lightPart) * 100;
  if (!Number.isFinite(sat) || !Number.isFinite(light)) return null;
  return hslToRgb(hue, sat, light, parseAlphaToken(alphaToken));
}

export function parseColor(input: string): Rgba | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;
  if (
    value === 'none' ||
    value === 'transparent' ||
    value === 'currentcolor' ||
    value === 'inherit' ||
    value === 'initial' ||
    value === 'unset' ||
    value.startsWith('url(') ||
    value.startsWith('var(')
  ) {
    return null;
  }
  if (value.startsWith('#')) return parseHex(value);
  if (value.startsWith('rgb')) return parseRgbFunction(value);
  if (value.startsWith('hsl')) return parseHslFunction(value);
  const named = NAMED_COLORS[value];
  return named ? parseHex(named) : null;
}

export function toHex(color: Rgba): string {
  const hex = (channel: number) => channel.toString(16).padStart(2, '0');
  return `#${hex(color.r)}${hex(color.g)}${hex(color.b)}`;
}

export function toCssColor(color: Rgba): string {
  if (color.a >= 1) return toHex(color);
  const alpha = Number(color.a.toFixed(3));
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
}

export function colorKey(color: Rgba): string {
  return toCssColor(color);
}

export function hexToRgba(hex: string, alpha = 1): Rgba | null {
  const parsed = parseHex(hex.trim());
  if (!parsed) return null;
  return { ...parsed, a: clampAlpha(alpha) };
}

export function relativeLuminance(color: Rgba): number {
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** Best readable text color for a swatch. */
export function contrastText(color: Rgba): '#ffffff' | '#10131b' {
  return relativeLuminance(color) > 0.45 ? '#10131b' : '#ffffff';
}

/** Split a style string into declarations without breaking url(...) or quotes. */
function splitDeclarations(style: string): string[] {
  const declarations: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;
  for (const char of style) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(') depth += 1;
    if (char === ')') depth = Math.max(0, depth - 1);
    if (char === ';' && depth === 0) {
      if (current.trim()) declarations.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) declarations.push(current.trim());
  return declarations;
}

function splitDeclaration(declaration: string): { property: string; value: string } | null {
  let depth = 0;
  let quote: string | null = null;
  for (let index = 0; index < declaration.length; index += 1) {
    const char = declaration[index];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '(') depth += 1;
    if (char === ')') depth = Math.max(0, depth - 1);
    if (char === ':' && depth === 0) {
      return {
        property: declaration.slice(0, index).trim().toLowerCase(),
        value: declaration.slice(index + 1).trim(),
      };
    }
  }
  return null;
}

function forEachColorToken(
  value: string,
  callback: (token: string, color: Rgba) => string,
): { value: string; count: number } {
  let count = 0;
  const next = value.replace(COLOR_TOKEN_RE, (token) => {
    if (token.toLowerCase().startsWith('url(')) return token;
    const color = parseColor(token);
    if (!color || color.a === 0) return token;
    count += 1;
    return callback(token, color);
  });
  return { value: next, count };
}

interface ColorAccumulator {
  color: Rgba;
  count: number;
}

function collectFromDeclaration(
  property: string,
  value: string,
  accumulator: Map<string, ColorAccumulator>,
): void {
  if (!COLOR_PROPERTIES.has(property) && !property.startsWith('--')) return;
  forEachColorToken(value, (token, color) => {
    const key = colorKey(color);
    const existing = accumulator.get(key);
    if (existing) existing.count += 1;
    else accumulator.set(key, { color, count: 1 });
    return token;
  });
}

/** Find every color used in presentation attributes, inline styles, and <style> blocks. */
export function detectColors(svg: string): ColorEntry[] {
  const { parsed } = parseSvg(svg);
  if (!parsed) return [];
  const accumulator = new Map<string, ColorAccumulator>();

  for (const element of Array.from(parsed.doc.getElementsByTagName('*'))) {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.localName.toLowerCase();
      if (name === 'style') {
        for (const declaration of splitDeclarations(attr.value)) {
          const parsedDeclaration = splitDeclaration(declaration);
          if (parsedDeclaration) {
            collectFromDeclaration(parsedDeclaration.property, parsedDeclaration.value, accumulator);
          }
        }
        continue;
      }
      if (name === 'font') {
        const sizeMatch = /(?:^|\s)(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))(?:\s|$)/i.exec(
          attr.value,
        );
        if (sizeMatch?.[1]) {
          const color = parseColor(sizeMatch[1]);
          if (color) {
            const key = colorKey(color);
            const existing = accumulator.get(key);
            if (existing) existing.count += 1;
            else accumulator.set(key, { color, count: 1 });
          }
        }
        continue;
      }
      if (COLOR_ATTRIBUTES.has(name)) {
        const color = parseColor(attr.value);
        if (color && color.a > 0) {
          const key = colorKey(color);
          const existing = accumulator.get(key);
          if (existing) existing.count += 1;
          else accumulator.set(key, { color, count: 1 });
        }
      }
    }

    if (element.localName.toLowerCase() === 'style') {
      const css = (element.textContent ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const block of css.matchAll(/\{([^{}]*)\}/g)) {
        const body = block[1] ?? '';
        for (const declaration of splitDeclarations(body)) {
          const parsedDeclaration = splitDeclaration(declaration);
          if (parsedDeclaration) {
            collectFromDeclaration(parsedDeclaration.property, parsedDeclaration.value, accumulator);
          }
        }
      }
    }
  }

  return Array.from(accumulator.entries())
    .map(([key, value]) => ({
      key,
      hex: toHex(value.color),
      r: value.color.r,
      g: value.color.g,
      b: value.color.b,
      a: value.color.a,
      count: value.count,
    }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export interface ReplaceColorResult {
  svg: string;
  count: number;
  error?: string;
}

/** Replace every occurrence of one normalized color while preserving the document structure. */
export function replaceColor(svg: string, fromKey: string, target: Rgba): ReplaceColorResult {
  const { parsed, error } = parseSvg(svg);
  if (!parsed) return { svg, count: 0, error: error ?? 'Invalid SVG.' };
  const replacement = toCssColor(target);
  let count = 0;

  const replaceInValue = (value: string): string => {
    const result = forEachColorToken(value, (token, color) => {
      if (colorKey(color) !== fromKey) return token;
      count += 1;
      return replacement;
    });
    return result.value;
  };

  const replaceInDeclarations = (style: string): string => {
    const declarations = splitDeclarations(style).map((declaration) => {
      const parsedDeclaration = splitDeclaration(declaration);
      if (!parsedDeclaration) return declaration;
      const { property, value } = parsedDeclaration;
      if (!COLOR_PROPERTIES.has(property) && !property.startsWith('--')) return declaration;
      return `${property}: ${replaceInValue(value)}`;
    });
    return declarations.join('; ');
  };

  for (const element of Array.from(parsed.doc.getElementsByTagName('*'))) {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.localName.toLowerCase();
      if (name === 'style') {
        const next = replaceInDeclarations(attr.value);
        if (next !== attr.value) element.setAttribute(attr.name, next);
        continue;
      }
      if (name === 'font') {
        const next = replaceInValue(attr.value);
        if (next !== attr.value) element.setAttribute(attr.name, next);
        continue;
      }
      if (COLOR_ATTRIBUTES.has(name)) {
        const color = parseColor(attr.value);
        if (color && colorKey(color) === fromKey) {
          element.setAttribute(attr.name, replacement);
          count += 1;
        }
      }
    }

    if (element.localName.toLowerCase() === 'style') {
      const original = element.textContent ?? '';
      const next = original.replace(/\{([^{}]*)\}/g, (_match, body: string) => {
        const declarations = splitDeclarations(body).map((declaration) => {
          const parsedDeclaration = splitDeclaration(declaration);
          if (!parsedDeclaration) return declaration;
          const { property, value } = parsedDeclaration;
          if (!COLOR_PROPERTIES.has(property) && !property.startsWith('--')) return declaration;
          return `${property}: ${replaceInValue(value)}`;
        });
        return `{${declarations.join('; ')}}`;
      });
      if (next !== original) element.textContent = next;
    }
  }

  if (count === 0) return { svg, count: 0 };
  return { svg: serializeSvgElement(parsed.root), count };
}

export function paletteToCss(colors: ColorEntry[], prefix = 'vf'): string {
  const lines = colors.map((color, index) => {
    const value = color.a < 1 ? toCssColor(color) : color.hex;
    return `  --${prefix}-${index + 1}: ${value}; /* ${color.count} use${color.count === 1 ? '' : 's'} */`;
  });
  return `:root {\n${lines.join('\n')}\n}\n`;
}

export function paletteToJson(colors: ColorEntry[]): string {
  return `${JSON.stringify(
    colors.map((color) => ({
      hex: color.hex,
      rgba: toCssColor(color),
      uses: color.count,
    })),
    null,
    2,
  )}\n`;
}
