export type XmlTokenType =
  | 'tag'
  | 'attr'
  | 'string'
  | 'comment'
  | 'text'
  | 'punct'
  | 'keyword'
  | 'plain';

export interface XmlToken {
  type: XmlTokenType;
  value: string;
}

const NAME_START = /[A-Za-z_:]/;
const NAME_CHAR = /[A-Za-z0-9_:.\-]/;

/**
 * A small, dependency-free XML/SVG tokenizer for syntax highlighting.
 * It returns plain data; callers render tokens as React text nodes (never HTML).
 */
export function tokenizeXml(source: string): XmlToken[] {
  const code = source.replace(/\r\n?/g, '\n');
  const tokens: XmlToken[] = [];
  let index = 0;
  let textBuffer = '';

  const flushText = () => {
    if (textBuffer) {
      tokens.push({ type: 'text', value: textBuffer });
      textBuffer = '';
    }
  };

  while (index < code.length) {
    const char = code[index];

    if (char !== '<') {
      textBuffer += char;
      index += 1;
      continue;
    }

    // Comments
    if (code.startsWith('<!--', index)) {
      flushText();
      const end = code.indexOf('-->', index + 4);
      const stop = end === -1 ? code.length : end + 3;
      tokens.push({ type: 'comment', value: code.slice(index, stop) });
      index = stop;
      continue;
    }

    // CDATA
    if (code.startsWith('<![CDATA[', index)) {
      flushText();
      const end = code.indexOf(']]>', index + 9);
      const stop = end === -1 ? code.length : end + 3;
      tokens.push({ type: 'text', value: code.slice(index, stop) });
      index = stop;
      continue;
    }

    // Processing instructions and doctype
    if (code.startsWith('<?', index) || code.startsWith('<!', index)) {
      flushText();
      const end = code.indexOf('>', index + 2);
      const stop = end === -1 ? code.length : end + 1;
      tokens.push({ type: 'keyword', value: code.slice(index, stop) });
      index = stop;
      continue;
    }

    // Tags: <name ...>, </name>, <name ... />
    if (code[index + 1] === '/' || NAME_START.test(code[index + 1] ?? '')) {
      flushText();
      let cursor = index + 1;
      const isClosing = code[cursor] === '/';
      if (isClosing) cursor += 1;

      let nameEnd = cursor;
      while (nameEnd < code.length && NAME_CHAR.test(code[nameEnd] ?? '')) nameEnd += 1;
      const name = code.slice(cursor, nameEnd);
      if (!name) {
        textBuffer += char;
        index += 1;
        continue;
      }

      // Find the closing '>' outside of quoted attribute values.
      let end = nameEnd;
      let quote: string | null = null;
      while (end < code.length) {
        const current = code[end];
        if (quote) {
          if (current === quote) quote = null;
        } else if (current === '"' || current === "'") {
          quote = current;
        } else if (current === '>') {
          break;
        }
        end += 1;
      }
      if (end >= code.length) {
        // Unterminated tag: render the remainder as plain text.
        tokens.push({ type: 'plain', value: code.slice(index) });
        index = code.length;
        break;
      }

      tokens.push({ type: 'punct', value: isClosing ? '</' : '<' });
      tokens.push({ type: 'tag', value: name });

      let pos = nameEnd;
      while (pos < end) {
        const current = code[pos] ?? '';
        if (/\s/.test(current)) {
          let wsEnd = pos;
          while (wsEnd < end && /\s/.test(code[wsEnd] ?? '')) wsEnd += 1;
          tokens.push({ type: 'plain', value: code.slice(pos, wsEnd) });
          pos = wsEnd;
          continue;
        }
        // The slash in a self-closing "/>" is emitted together with ">" below.
        if (current === '/' && pos === end - 1) break;
        if (current === '/' || current === '=') {
          tokens.push({ type: 'punct', value: current });
          pos += 1;
          continue;
        }
        // Attribute name
        let attrEnd = pos;
        while (attrEnd < end && NAME_CHAR.test(code[attrEnd] ?? '')) attrEnd += 1;
        if (attrEnd === pos) {
          tokens.push({ type: 'plain', value: current });
          pos += 1;
          continue;
        }
        tokens.push({ type: 'attr', value: code.slice(pos, attrEnd) });
        pos = attrEnd;

        // Optional whitespace, '=' and value
        let look = pos;
        while (look < end && /\s/.test(code[look] ?? '')) look += 1;
        if (code[look] === '=') {
          tokens.push({ type: 'plain', value: code.slice(pos, look) });
          tokens.push({ type: 'punct', value: '=' });
          look += 1;
          let valueStart = look;
          while (valueStart < end && /\s/.test(code[valueStart] ?? '')) valueStart += 1;
          tokens.push({ type: 'plain', value: code.slice(look, valueStart) });
          const quoteChar = code[valueStart];
          if (quoteChar === '"' || quoteChar === "'") {
            let valueEnd = valueStart + 1;
            while (valueEnd < end && code[valueEnd] !== quoteChar) valueEnd += 1;
            valueEnd = Math.min(end, valueEnd + 1);
            tokens.push({ type: 'string', value: code.slice(valueStart, valueEnd) });
            pos = valueEnd;
          } else {
            let valueEnd = valueStart;
            while (valueEnd < end && !/[\s>]/.test(code[valueEnd] ?? '')) valueEnd += 1;
            if (valueEnd > valueStart) {
              tokens.push({ type: 'string', value: code.slice(valueStart, valueEnd) });
            }
            pos = valueEnd;
          }
        } else {
          pos = look;
        }
      }

      if (code[end - 1] === '/') {
        tokens.push({ type: 'punct', value: '/>' });
      } else {
        tokens.push({ type: 'punct', value: '>' });
      }
      index = end + 1;
      continue;
    }

    textBuffer += char;
    index += 1;
  }

  flushText();
  return tokens;
}

/** Tokenize and split into lines so each line can be rendered with a line number. */
export function highlightXmlLines(code: string): XmlToken[][] {
  const tokens = tokenizeXml(code);
  const lines: XmlToken[][] = [[]];

  for (const token of tokens) {
    const parts = token.value.split('\n');
    parts.forEach((part, partIndex) => {
      if (partIndex > 0) lines.push([]);
      if (part) {
        const current = lines[lines.length - 1];
        if (current) current.push({ type: token.type, value: part });
      }
    });
  }

  return lines;
}

export function plainLines(code: string): string[] {
  const normalized = code.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  return normalized.split('\n');
}
