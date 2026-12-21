import { describe, expect, it } from 'vitest';
import { isSvgFile, readSvgFile, readSvgFiles, validateSvgText } from './validation';

const VALID = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';

describe('isSvgFile', () => {
  it('accepts .svg names and the SVG MIME type', () => {
    expect(isSvgFile(new File(['x'], 'icon.svg', { type: '' }))).toBe(true);
    expect(isSvgFile(new File(['x'], 'ICON.SVG'))).toBe(true);
    expect(isSvgFile(new File(['x'], 'noext', { type: 'image/svg+xml' }))).toBe(true);
  });

  it('rejects other files', () => {
    expect(isSvgFile(new File(['x'], 'logo.png', { type: 'image/png' }))).toBe(false);
    expect(isSvgFile(new File(['x'], 'icon.svgz'))).toBe(false);
    expect(isSvgFile(new File(['x'], 'readme.txt', { type: 'text/plain' }))).toBe(false);
  });
});

describe('validateSvgText', () => {
  it('accepts valid SVG markup', () => {
    expect(validateSvgText(VALID)).toEqual({ ok: true });
    expect(validateSvgText('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>').ok).toBe(true);
  });

  it('rejects empty or whitespace content', () => {
    const result = validateSvgText('   \n ');
    expect(result.ok).toBe(false);
    expect(result.error).toBe('This file is empty.');
  });

  it('rejects binary content containing null bytes', () => {
    const result = validateSvgText('<svg>\u0000</svg>');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/binary/i);
  });

  it('rejects malformed and non-SVG XML', () => {
    expect(validateSvgText('<svg><g></svg>').ok).toBe(false);
    expect(validateSvgText('<html><body>nope</body></html>').error).toMatch(/root element/i);
  });
});

describe('readSvgFile', () => {
  it('reads a valid SVG', async () => {
    const file = new File([VALID], 'icon.svg', { type: 'image/svg+xml' });
    const result = await readSvgFile(file, 1024 * 1024);
    expect(result.error).toBeUndefined();
    expect(result.name).toBe('icon.svg');
    expect(result.content).toContain('<rect');
  });

  it('rejects a non-SVG file with a clear message', async () => {
    const result = await readSvgFile(new File(['x'], 'photo.png', { type: 'image/png' }), 1024);
    expect(result.content).toBe('');
    expect(result.error).toMatch(/not an SVG/i);
  });

  it('rejects .svgz with an explicit message', async () => {
    const result = await readSvgFile(new File(['x'], 'icons.svgz'), 1024);
    expect(result.error).toMatch(/svgz/i);
  });

  it('rejects empty files', async () => {
    const result = await readSvgFile(new File([], 'empty.svg'), 1024);
    expect(result.error).toMatch(/empty/i);
  });

  it('rejects oversized files before reading', async () => {
    const big = new File(['<svg xmlns="http://www.w3.org/2000/svg">' + 'x'.repeat(2048) + '</svg>'], 'big.svg');
    const result = await readSvgFile(big, 512);
    expect(result.content).toBe('');
    expect(result.error).toMatch(/larger than/i);
  });

  it('processes mixed batches and keeps one result per file', async () => {
    const files = [
      new File([VALID], 'a.svg'),
      new File(['not svg'], 'b.txt', { type: 'text/plain' }),
      new File(['<svg><g></svg>'], 'broken.svg'),
      new File([VALID], 'c.svg'),
    ];
    const results = await readSvgFiles(files, 1024 * 1024);
    expect(results).toHaveLength(4);
    expect(results.map((item) => Boolean(item.error))).toEqual([false, true, true, false]);
    expect(results.map((item) => item.name)).toEqual(['a.svg', 'b.txt', 'broken.svg', 'c.svg']);
  });
});
