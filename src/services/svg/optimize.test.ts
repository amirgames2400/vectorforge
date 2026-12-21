import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIMIZER_SETTINGS, optimizeSvg, presetDefaults } from './optimize';

const INPUT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <!-- a long explanatory comment that should disappear -->
  <title>Keep me</title>
  <desc>Keep me too</desc>
  <metadata>generator: test</metadata>
  <g id="unused-group">
    <rect x="10.123456" y="20.654321" width="30.987654" height="40.111111" fill="#7967f5"/>
    <circle cx="50" cy="50" r="10.555555" fill="#24c9a0"/>
  </g>
</svg>`;

describe('presetDefaults', () => {
  it('returns the safe preset without destructive plugins', () => {
    const safe = presetDefaults('safe');
    expect(safe.precision).toBe(4);
    expect(safe.cleanupIds).toBe(false);
    expect(safe.collapseGroups).toBe(false);
    expect(safe.mergePaths).toBe(false);
    expect(safe.convertShapeToPath).toBe(false);
    expect(safe.removeHiddenElems).toBe(false);
  });

  it('returns the aggressive preset with multipass enabled', () => {
    const aggressive = presetDefaults('aggressive');
    expect(aggressive.multipass).toBe(true);
    expect(aggressive.precision).toBe(2);
  });

  it('returns the balanced defaults', () => {
    expect(presetDefaults('balanced')).toEqual(DEFAULT_OPTIMIZER_SETTINGS);
    expect(DEFAULT_OPTIMIZER_SETTINGS.removeTitle).toBe(false);
    expect(DEFAULT_OPTIMIZER_SETTINGS.cleanupIds).toBe(true);
  });
});

describe('optimizeSvg', () => {
  it('removes comments and metadata and reduces size', () => {
    const result = optimizeSvg(INPUT, presetDefaults('balanced'));
    expect(result.error).toBeUndefined();
    expect(result.data).not.toContain('long explanatory comment');
    expect(result.data).not.toContain('<metadata');
    expect(result.optimizedSize).toBeLessThan(result.originalSize);
    expect(result.originalSize).toBeGreaterThan(0);
    expect(result.data).toContain('<svg');
    // Balanced mode converts simple shapes to paths.
    expect(result.data).toMatch(/<(path|rect)/);
  });

  it('keeps <title> by default and removes it when requested', () => {
    const kept = optimizeSvg(INPUT, presetDefaults('balanced'));
    expect(kept.data).toContain('<title>Keep me</title>');
    const removed = optimizeSvg(INPUT, { ...presetDefaults('balanced'), removeTitle: true });
    expect(removed.data).not.toContain('<title>');
  });

  it('sanitizes scripts before optimizing', () => {
    const unsafe = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><rect width="10" height="10" onclick="alert(2)"/></svg>';
    const result = optimizeSvg(unsafe, presetDefaults('balanced'));
    expect(result.error).toBeUndefined();
    expect(result.data).not.toMatch(/<script|onclick/i);
    expect(result.data).toMatch(/<(path|rect)/);
  });

  it('honours pretty output', () => {
    const result = optimizeSvg(INPUT, { ...presetDefaults('balanced'), pretty: true });
    expect(result.error).toBeUndefined();
    expect(result.data).toContain('\n');
    expect(result.data).toMatch(/\n\s+</);
  });

  it('respects float precision', () => {
    const coarse = optimizeSvg(INPUT, { ...presetDefaults('balanced'), precision: 1 });
    expect(coarse.data).not.toContain('10.123456');
  });

  it('returns an error for invalid input', () => {
    const result = optimizeSvg('<svg><g></svg>', presetDefaults('balanced'));
    expect(result.error).toBeTruthy();
    expect(result.data).toBe('');
    expect(result.optimizedSize).toBe(0);
  });

  it('reports byte sizes using UTF-8 length', () => {
    const result = optimizeSvg(INPUT, presetDefaults('safe'));
    expect(result.originalSize).toBe(new TextEncoder().encode(INPUT).length);
    expect(result.optimizedSize).toBe(new TextEncoder().encode(result.data).length);
  });
});
