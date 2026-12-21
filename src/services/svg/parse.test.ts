import { describe, expect, it } from 'vitest';
import {
  getRootAttribute,
  getSvgDimensions,
  isXlinkHref,
  normalizeSvgSource,
  parseLength,
  parseSvg,
  parseViewBox,
  setRootDimensions,
  SVG_NAMESPACE,
} from './parse';

describe('normalizeSvgSource', () => {
  it('injects the SVG namespace when missing', () => {
    const normalized = normalizeSvgSource('<svg viewBox="0 0 10 10"><rect/></svg>');
    expect(normalized).toContain(`xmlns="${SVG_NAMESPACE}"`);
    expect(normalized).toContain('viewBox="0 0 10 10"');
  });

  it('leaves markup with an explicit namespace intact', () => {
    const input = '<svg xmlns="http://www.w3.org/2000/svg"><g/></svg>';
    expect(normalizeSvgSource(input)).toBe(input);
  });

  it('strips a leading BOM before adding the namespace', () => {
    expect(normalizeSvgSource('\uFEFF<svg/>')).toBe(`<svg xmlns="${SVG_NAMESPACE}"/>`);
  });
});

describe('parseSvg', () => {
  it('parses HTML-like unclosed tags as XML errors', () => {
    expect(parseSvg('<svg><rect></svg>').parsed).toBeNull();
  });

  it('parses valid SVG into a document', () => {
    const { parsed, error } = parseSvg('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg>');
    expect(error).toBeUndefined();
    expect(parsed?.root.localName).toBe('svg');
    expect(parsed?.doc.getElementsByTagName('circle')).toHaveLength(1);
    expect(getRootAttribute(parsed!.root, 'viewBox')).toBe('0 0 24 24');
  });

  it('reports empty input', () => {
    const result = parseSvg('   ');
    expect(result.parsed).toBeNull();
    expect(result.error).toBe('The file is empty.');
  });

  it('rejects a non-svg root element', () => {
    const result = parseSvg('<div><span/></div>');
    expect(result.parsed).toBeNull();
    expect(result.error).toMatch(/root element must be <svg>/i);
  });

  it('reports malformed XML with a readable message', () => {
    const result = parseSvg('<svg><g></svg>');
    expect(result.parsed).toBeNull();
    expect(result.error).toMatch(/Malformed SVG/i);
  });

  it('handles entities without breaking well-formed documents', () => {
    const { parsed } = parseSvg('<svg xmlns="http://www.w3.org/2000/svg"><text>A &amp; B</text></svg>');
    expect(parsed?.doc.getElementsByTagName('text')[0]?.textContent).toBe('A & B');
  });
});

describe('parseLength & parseViewBox', () => {
  it('parses absolute pixel lengths only', () => {
    expect(parseLength('24')).toBe(24);
    expect(parseLength('24px')).toBe(24);
    expect(parseLength('12.5px')).toBe(12.5);
    expect(parseLength('100%')).toBeNull();
    expect(parseLength('2em')).toBeNull();
    expect(parseLength('0')).toBeNull();
    expect(parseLength(null)).toBeNull();
  });

  it('parses valid viewBox values', () => {
    expect(parseViewBox('0 0 24 24')).toEqual({ x: 0, y: 0, width: 24, height: 24, raw: '0 0 24 24' });
    expect(parseViewBox('0,0,100,50')?.width).toBe(100);
    expect(parseViewBox('0 0 0 10')).toBeNull();
    expect(parseViewBox('0 0 10')).toBeNull();
    expect(parseViewBox('a b c d')).toBeNull();
    expect(parseViewBox(null)).toBeNull();
  });
});

describe('getSvgDimensions', () => {
  it('uses explicit width and height', () => {
    const dims = getSvgDimensions('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48" viewBox="0 0 32 24"/>');
    expect(dims.width).toBe(64);
    expect(dims.height).toBe(48);
    expect(dims.effectiveWidth).toBe(64);
    expect(dims.effectiveHeight).toBe(48);
    expect(dims.hasIntrinsicSize).toBe(true);
    expect(dims.viewBox).toBe('0 0 32 24');
  });

  it('falls back to the viewBox when no intrinsic size exists', () => {
    const dims = getSvgDimensions('<svg viewBox="0 0 120 80"><rect width="120" height="80"/></svg>');
    expect(dims.hasIntrinsicSize).toBe(false);
    expect(dims.effectiveWidth).toBe(120);
    expect(dims.effectiveHeight).toBe(80);
    expect(dims.viewBoxWidth).toBe(120);
  });

  it('derives the missing side from width plus viewBox', () => {
    const dims = getSvgDimensions('<svg width="48" viewBox="0 0 24 12"/>');
    expect(dims.width).toBe(48);
    expect(dims.height).toBeNull();
    expect(dims.effectiveHeight).toBe(24);
    expect(dims.effectiveWidth).toBe(48);
  });

  it('defaults to 300×150 for invalid input or percentage sizes without viewBox', () => {
    expect(getSvgDimensions('nope').effectiveWidth).toBe(300);
    const dims = getSvgDimensions('<svg width="100%" height="100%"/>');
    expect(dims.effectiveWidth).toBe(300);
    expect(dims.effectiveHeight).toBe(150);
  });
});

describe('setRootDimensions', () => {
  it('sets numeric width and height on the root', () => {
    const output = setRootDimensions('<svg viewBox="0 0 10 10"><rect/></svg>', 2001.4, 1000.6);
    expect(output).toContain('width="2001"');
    expect(output).toContain('height="1001"');
    const dims = getSvgDimensions(output);
    expect(dims.effectiveWidth).toBe(2001);
    expect(dims.effectiveHeight).toBe(1001);
  });
});

describe('isXlinkHref', () => {
  it('recognizes href attribute spellings', () => {
    expect(isXlinkHref('href')).toBe(true);
    expect(isXlinkHref('xlink:href')).toBe(true);
    expect(isXlinkHref('src')).toBe(false);
  });
});
