import { describe, expect, it } from 'vitest';
import {
  colorKey,
  contrastText,
  detectColors,
  hexToRgba,
  hslToRgb,
  paletteToCss,
  paletteToJson,
  parseColor,
  relativeLuminance,
  replaceColor,
  rgbToHsl,
  toCssColor,
  toHex,
} from './colors';

describe('color parsing and conversion', () => {
  it('parses hex colors (3 and 6 digit)', () => {
    expect(parseColor('#f00')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor('#7967F5')).toEqual({ r: 121, g: 103, b: 245, a: 1 });
    expect(parseColor('#24c9a0')).toEqual({ r: 36, g: 201, b: 160, a: 1 });
  });

  it('parses rgb/rgba and named colors', () => {
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor('rgba(255, 0, 0, 0.5)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(parseColor('red')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor('white')?.g).toBe(255);
  });

  it('rejects keywords and invalid values', () => {
    expect(parseColor('none')).toBeNull();
    expect(parseColor('transparent')).toBeNull();
    expect(parseColor('currentColor')).toBeNull();
    expect(parseColor('url(#g)')).toBeNull();
    expect(parseColor('rgb(10, 20)')).toBeNull();
    expect(parseColor('')).toBeNull();
    expect(parseColor('not-a-color')).toBeNull();
  });

  it('parses hsl/hsla functions', () => {
    const red = parseColor('hsl(0, 100%, 50%)');
    expect(red).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    const blue = parseColor('hsla(240, 100%, 50%, 0.25)');
    expect(blue).toEqual({ r: 0, g: 0, b: 255, a: 0.25 });
  });

  it('converts between rgb and hsl', () => {
    const hsl = rgbToHsl({ r: 41, g: 128, b: 185, a: 1 });
    expect(hsl.h).toBeCloseTo(204, 0);
    expect(hsl.s).toBeCloseTo(64, 0);
    expect(hsl.l).toBeCloseTo(44, 0);
    const rgb = hslToRgb(hsl.h, hsl.s, hsl.l, 1);
    // HSL is an approximation, so allow ±1 per channel after the round trip.
    expect(Math.abs(rgb.r - 41)).toBeLessThanOrEqual(1);
    expect(Math.abs(rgb.g - 128)).toBeLessThanOrEqual(1);
    expect(Math.abs(rgb.b - 185)).toBeLessThanOrEqual(1);
  });

  it('handles hue wraparound in hslToRgb', () => {
    const red = hslToRgb(360, 100, 50);
    expect(red.r).toBe(255);
    expect(red.g).toBe(0);
    const wrapped = hslToRgb(-60, 100, 50);
    expect(wrapped.b).toBe(255);
  });

  it('formats hex and css values', () => {
    expect(toHex({ r: 255, g: 0, b: 0, a: 1 })).toBe('#ff0000');
    expect(toCssColor({ r: 121, g: 103, b: 245, a: 1 })).toBe('#7967f5');
    expect(toCssColor({ r: 255, g: 0, b: 0, a: 0.5 })).toBe('rgba(255, 0, 0, 0.5)');
    expect(colorKey({ r: 0, g: 0, b: 255, a: 1 })).toBe('#0000ff');
    expect(hexToRgba('#24c9a0', 0.4)).toEqual({ r: 36, g: 201, b: 160, a: 0.4 });
    expect(hexToRgba('nope')).toBeNull();
  });

  it('computes luminance and contrast text', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 5);
    expect(contrastText({ r: 255, g: 255, b: 255, a: 1 })).toBe('#10131b');
    expect(contrastText({ r: 16, g: 19, b: 27, a: 1 })).toBe('#ffffff');
  });
});

describe('detectColors', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <defs><linearGradient id="g"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="rgba(255,0,0,0.5)"/></linearGradient></defs>
    <style>.cls-1 { fill: #24c9a0; stroke: #FF0000; }</style>
    <rect class="cls-1" fill="#ff0000" width="10" height="10"/>
    <circle cx="5" cy="5" r="4" style="fill: rgb(36, 201, 160); stroke: #7967f5"/>
    <path d="M0 0h10" fill="none"/>
  </svg>`;

  it('detects colors in attributes, inline styles, gradients and style blocks', () => {
    const colors = detectColors(svg);
    const keys = colors.map((entry) => entry.key);
    expect(keys).toContain('#ff0000');
    expect(keys).toContain('rgba(255, 0, 0, 0.5)');
    expect(keys).toContain('#24c9a0');
    expect(keys).toContain('#7967f5');
    expect(keys).not.toContain('none');
  });

  it('counts usages and sorts by frequency', () => {
    const colors = detectColors(svg);
    const red = colors.find((entry) => entry.key === '#ff0000');
    const teal = colors.find((entry) => entry.key === '#24c9a0');
    expect(red?.count).toBe(3);
    expect(teal?.count).toBe(2);
    expect(colors[0]?.key).toBe('#ff0000');
    expect(red?.hex).toBe('#ff0000');
    expect(red?.r).toBe(255);
    expect(red?.a).toBe(1);
  });

  it('normalizes hex case before grouping', () => {
    const colors = detectColors(svg);
    // Opaque red and 50% red share the same hex but remain distinct keys.
    expect(colors.filter((entry) => entry.hex === '#ff0000')).toHaveLength(2);
    expect(colors.filter((entry) => entry.key === '#ff0000')).toHaveLength(1);
    expect(colors.some((entry) => entry.key === 'rgba(255, 0, 0, 0.5)')).toBe(true);
  });

  it('returns an empty array for invalid markup', () => {
    expect(detectColors('<svg><g></svg>')).toEqual([]);
  });
});

describe('replaceColor', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <style>.a { fill: #ff0000; }</style>
    <rect class="a" fill="#ff0000" style="stroke: rgb(255, 0, 0)" width="10" height="10"/>
    <circle cx="4" cy="4" r="2" fill="#24c9a0"/>
  </svg>`;

  it('replaces every matching occurrence and reports the count', () => {
    const result = replaceColor(svg, '#ff0000', { r: 0, g: 0, b: 255, a: 1 });
    expect(result.error).toBeUndefined();
    expect(result.count).toBe(3);
    expect(result.svg).not.toMatch(/#ff0000/i);
    expect(result.svg).not.toMatch(/rgb\(255, 0, 0\)/);
    expect(result.svg).toContain('#0000ff');
    expect(result.svg).toContain('#24c9a0');
  });

  it('writes rgba when the target has alpha', () => {
    const result = replaceColor(svg, '#24c9a0', { r: 36, g: 201, b: 160, a: 0.25 });
    expect(result.count).toBe(1);
    expect(result.svg).toContain('rgba(36, 201, 160, 0.25)');
  });

  it('returns zero for a color that is not present', () => {
    const result = replaceColor(svg, '#123456', { r: 0, g: 0, b: 0, a: 1 });
    expect(result.count).toBe(0);
    expect(result.svg).toBe(svg);
  });

  it('reports an error for invalid SVG', () => {
    const result = replaceColor('<svg><g></svg>', '#ff0000', { r: 0, g: 0, b: 0, a: 1 });
    expect(result.error).toBeTruthy();
    expect(result.count).toBe(0);
  });
});

describe('palette exports', () => {
  const colors = [
    { key: '#ff0000', hex: '#ff0000', r: 255, g: 0, b: 0, a: 1, count: 3 },
    { key: '#24c9a0', hex: '#24c9a0', r: 36, g: 201, b: 160, a: 1, count: 1 },
  ];

  it('builds CSS custom properties', () => {
    const css = paletteToCss(colors);
    expect(css).toContain('--vf-1: #ff0000;');
    expect(css).toContain('--vf-2: #24c9a0;');
    expect(paletteToCss(colors, 'app')).toContain('--app-1:');
  });

  it('builds valid JSON with usage counts', () => {
    const json = JSON.parse(paletteToJson(colors)) as Array<Record<string, unknown>>;
    expect(json).toHaveLength(2);
    expect(json[0]?.hex).toBe('#ff0000');
    expect(json[0]?.uses).toBe(3);
  });
});
