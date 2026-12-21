import { describe, expect, it } from 'vitest';
import { sanitizeSvg } from './sanitize';

const UNSAFE = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100" onload="alert(1)">
  <script>window.hacked = true;</script>
  <title>Unsafe test</title>
  <desc>Demo</desc>
  <style>
    @import url("https://evil.example/a.css");
    .a { fill: #7967f5; background: url(https://evil.example/bg.png); }
  </style>
  <a href="javascript:alert(1)"><rect class="a" width="20" height="20" onclick="alert(2)"/></a>
  <use xlink:href="https://evil.example/sprite.svg#x"/>
  <image href="https://evil.example/tracker.png" width="10" height="10"/>
  <rect fill="url(https://evil.example/paint.svg#g)" width="5" height="5"/>
  <foreignObject width="20" height="20"><div xmlns="http://www.w3.org/1999/xhtml">html</div></foreignObject>
  <circle cx="10" cy="10" r="5" fill="#24c9a0"/>
</svg>`;

describe('sanitizeSvg', () => {
  it('removes scripts, handlers, foreignObject and unsafe URLs', () => {
    const result = sanitizeSvg(UNSAFE);
    expect(result.ok).toBe(true);
    const svg = result.svg;
    expect(svg).toContain('<svg');
    expect(svg).toContain('circle');
    expect(svg).toContain('#24c9a0');
    expect(svg).not.toMatch(/<script/i);
    expect(svg).not.toMatch(/onload/i);
    expect(svg).not.toMatch(/onclick/i);
    expect(svg).not.toMatch(/foreignObject/i);
    expect(svg).not.toMatch(/javascript:/i);
    expect(svg).not.toMatch(/evil\.example/);
    expect(svg).not.toMatch(/@import/i);
    // The XML prolog is not part of the serialized root.
    expect(svg.trim().startsWith('<svg')).toBe(true);
  });

  it('reports what was removed for transparency', () => {
    const { removed } = sanitizeSvg(UNSAFE);
    expect(removed.length).toBeGreaterThan(0);
    expect(removed.join(' | ')).toMatch(/script/);
  });

  it('keeps safe fragment references and embedded raster data', () => {
    const safe = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10">
      <defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs>
      <rect width="10" height="10" fill="url(#g)"/>
      <use xlink:href="#g"/>
      <image href="data:image/png;base64,iVBORw0KGgo=" width="4" height="4"/>
      <style>.x{fill:red}</style>
    </svg>`;
    const result = sanitizeSvg(safe);
    expect(result.ok).toBe(true);
    expect(result.svg).toContain('url(#g)');
    expect(result.svg).toContain('#g');
    expect(result.svg).toContain('data:image/png;base64');
    expect(result.removed).toEqual([]);
  });

  it('rejects invalid input with an error', () => {
    const result = sanitizeSvg('<svg><g></svg>');
    expect(result.ok).toBe(false);
    expect(result.svg).toBe('');
    expect(result.error).toBeTruthy();
  });

  it('rejects empty input', () => {
    expect(sanitizeSvg('  ').ok).toBe(false);
  });

  it('handles inline style attributes with unsafe URLs', () => {
    const result = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill:url(https://evil.example/x.svg#a);stroke:#fff" width="4" height="4"/></svg>',
    );
    expect(result.ok).toBe(true);
    expect(result.svg).not.toMatch(/evil\.example/);
    expect(result.svg).toContain('#fff');
  });
});
