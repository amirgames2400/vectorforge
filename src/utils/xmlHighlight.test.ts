import { describe, expect, it } from 'vitest';
import { highlightXmlLines, plainLines, tokenizeXml } from './xmlHighlight';

describe('tokenizeXml', () => {
  it('tokenizes tags, attributes and string values', () => {
    const tokens = tokenizeXml('<svg viewBox="0 0 10 10" fill=\'none\' />');
    expect(tokens).toEqual(
      expect.arrayContaining([
        { type: 'punct', value: '<' },
        { type: 'tag', value: 'svg' },
        { type: 'attr', value: 'viewBox' },
        { type: 'string', value: '"0 0 10 10"' },
        { type: 'attr', value: 'fill' },
        { type: 'string', value: "'none'" },
      ]),
    );
    expect(tokens.map((token) => token.value).join('')).toBe('<svg viewBox="0 0 10 10" fill=\'none\' />');
  });

  it('handles closing tags and whitespace', () => {
    const tokens = tokenizeXml('<g>  <rect/>  </g>');
    expect(tokens).toEqual(
      expect.arrayContaining([
        { type: 'tag', value: 'g' },
        { type: 'tag', value: 'rect' },
        { type: 'text', value: '  ' },
      ]),
    );
    const closing = tokens.filter(
      (token, index) => token.type === 'tag' && tokens[index - 1]?.value === '</',
    );
    expect(closing.map((token) => token.value)).toEqual(['g']);
  });

  it('captures comments, doctype and processing instructions', () => {
    expect(tokenizeXml('<!-- note -->')).toEqual([{ type: 'comment', value: '<!-- note -->' }]);
    expect(tokenizeXml('<?xml version="1.0"?>')).toEqual([
      { type: 'keyword', value: '<?xml version="1.0"?>' },
    ]);
    expect(tokenizeXml('<!DOCTYPE svg>')).toEqual([{ type: 'keyword', value: '<!DOCTYPE svg>' }]);
  });

  it('returns text for plain text', () => {
    expect(tokenizeXml('just text')).toEqual([{ type: 'text', value: 'just text' }]);
  });

  it('keeps an unterminated tag as plain text', () => {
    const tokens = tokenizeXml('start <svg width="10"');
    expect(tokens[0]).toEqual({ type: 'text', value: 'start ' });
    expect(tokens[1]?.type).toBe('plain');
    expect(tokens.map((token) => token.value).join('')).toBe('start <svg width="10"');
  });

  it('handles self-closing tags and attribute values containing ">"', () => {
    const source = '<path d="M0 0 > 5" />';
    const tokens = tokenizeXml(source);
    expect(tokens.map((token) => token.value).join('')).toBe(source);
    expect(tokens.some((token) => token.type === 'string' && token.value.includes('>'))).toBe(true);
  });
});

describe('highlightXmlLines', () => {
  it('splits tokens into lines and preserves all content', () => {
    const source = '<svg>\n  <rect width="10"/>\n</svg>';
    const lines = highlightXmlLines(source);
    expect(lines).toHaveLength(3);
    expect(lines.map((line) => line.map((token) => token.value).join('')).join('\n')).toBe(source);
  });

  it('keeps empty lines', () => {
    const source = '<svg>\n\n</svg>';
    expect(highlightXmlLines(source)).toHaveLength(3);
  });

  it('preserves CRLF by normalizing to LF', () => {
    const lines = highlightXmlLines('<svg>\r\n<g/>\r\n</svg>');
    expect(lines).toHaveLength(3);
  });
});

describe('plainLines', () => {
  it('splits text and drops one trailing newline', () => {
    expect(plainLines('a\nb\n')).toEqual(['a', 'b']);
    expect(plainLines('a\nb')).toEqual(['a', 'b']);
    expect(plainLines('')).toEqual(['']);
  });
});
