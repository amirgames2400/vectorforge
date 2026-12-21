import { describe, expect, it } from 'vitest';
import {
  buildSprite,
  buildSpritePreview,
  buildSpriteUsage,
  collectSvgIds,
  DEFAULT_SPRITE_OPTIONS,
  findInternalIdCollisions,
  prefixSvgInternalIds,
  type SpriteIconInput,
} from './sprite';

const icon = (name: string, id: string, body: string, extra = ''): SpriteIconInput => ({
  fileId: `f-${name}`,
  name,
  id,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"${extra}>${body}</svg>`,
});

const ICONS: SpriteIconInput[] = [
  icon('star.svg', 'star', '<title>Star icon</title><path d="M12 2 15 9H9Z" fill="#f2b84b"/>'),
  icon('check.svg', 'check', '<circle cx="12" cy="12" r="9" fill="none" stroke="#24c9a0"/>'),
];

describe('buildSprite', () => {
  it('wraps every icon in a <symbol> with its viewBox', () => {
    const result = buildSprite(ICONS, DEFAULT_SPRITE_OPTIONS);
    expect(result.error).toBeUndefined();
    expect(result.symbols.map((symbol) => symbol.id)).toEqual(['star', 'check']);
    expect(result.sprite).toContain('<symbol id="star" viewBox="0 0 24 24">');
    expect(result.sprite).toContain('<symbol id="check" viewBox="0 0 24 24">');
    // Title elements are stripped from symbols unless addTitles is enabled.
    expect(result.sprite).not.toContain('<title>Star icon</title>');
    // Root width/height are not copied onto symbols.
    expect(result.sprite).not.toMatch(/<symbol[^>]*\swidth=/);
  });

  it('applies the ID prefix and sanitizes unsafe IDs', () => {
    const icons = [icon('my icon.svg', 'My Icon!', '<rect width="4" height="4"/>')];
    const result = buildSprite(icons, { ...DEFAULT_SPRITE_OPTIONS, prefix: 'vf-' });
    const symbol = result.symbols[0];
    expect(symbol?.id).toBe('vf-my-icon');
    expect(result.sprite).toContain('id="vf-my-icon"');
    expect(result.warnings.some((warning) => warning.includes('adjusted'))).toBe(true);
  });

  it('deduplicates colliding symbol IDs', () => {
    const icons = [icon('a.svg', 'icon', '<rect width="4" height="4"/>'), icon('b.svg', 'icon', '<circle r="2"/>')];
    const result = buildSprite(icons, DEFAULT_SPRITE_OPTIONS);
    expect(result.symbols.map((symbol) => symbol.id)).toEqual(['icon', 'icon-2']);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('adds accessible titles when requested', () => {
    const result = buildSprite(
      [icon('arrow-left.svg', 'arrow', '<path d="M4 12h16"/>')],
      { ...DEFAULT_SPRITE_OPTIONS, addTitles: true },
    );
    expect(result.sprite).toContain('<title>arrow-left</title>');
    expect(result.symbols[0]?.id).toBe('arrow');
  });

  it('derives a viewBox from dimensions when one is missing', () => {
    const noViewBox: SpriteIconInput = {
      fileId: 'f1',
      name: 'box.svg',
      id: 'box',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20"/></svg>',
    };
    const result = buildSprite([noViewBox], DEFAULT_SPRITE_OPTIONS);
    expect(result.symbols[0]?.viewBox).toBe('0 0 40 20');
    expect(result.warnings).toEqual([]);
  });

  it('skips invalid icons and reports an error when none are usable', () => {
    const broken: SpriteIconInput = { fileId: 'x', name: 'broken.svg', id: 'broken', svg: '<svg><g></svg>' };
    const result = buildSprite([broken], DEFAULT_SPRITE_OPTIONS);
    expect(result.error).toMatch(/No valid icons/i);
    expect(result.symbols).toEqual([]);
    expect(result.warnings.some((warning) => warning.startsWith('broken.svg'))).toBe(true);
  });

  it('sanitizes icons before embedding them', () => {
    const dirty = icon('dirty.svg', 'dirty', '<script>alert(1)</script><rect width="4" height="4" onclick="alert(2)"/>');
    const result = buildSprite([dirty], DEFAULT_SPRITE_OPTIONS);
    expect(result.sprite).toContain('<rect');
    expect(result.sprite).not.toMatch(/<script/i);
    expect(result.sprite).not.toMatch(/onclick/i);
  });

  it('supports optimized and minified icons', () => {
    const result = buildSprite(
      [icon('dot.svg', 'dot', '<!-- comment --><circle cx="12" cy="12" r="4" fill="#7967f5"/>')],
      { ...DEFAULT_SPRITE_OPTIONS, optimizeIcons: true, minify: true },
    );
    expect(result.error).toBeUndefined();
    expect(result.sprite).not.toContain('<!--');
    expect(result.sprite).toContain('<symbol');
  });

  it('prefixes internal IDs when requested to avoid collisions', () => {
    const first = icon(
      'one.svg',
      'one',
      '<defs><linearGradient id="grad"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="4" height="4" fill="url(#grad)"/>',
    );
    const second = icon(
      'two.svg',
      'two',
      '<defs><linearGradient id="grad"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="4" height="4" fill="url(#grad)"/>',
    );
    const result = buildSprite([first, second], { ...DEFAULT_SPRITE_OPTIONS, prefixInternalIds: true });
    expect(result.error).toBeUndefined();
    const ids = collectSvgIds(result.sprite);
    // Symbol IDs plus prefixed gradient IDs are all unique.
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('one');
    expect(ids).toContain('two');
    expect(ids.some((id) => id.includes('grad'))).toBe(true);
  });
});

describe('sprite helpers', () => {
  it('collects IDs and detects collisions across icons', () => {
    const a = icon('a.svg', 'a', '<defs><linearGradient id="grad"/></defs>');
    const b = icon('b.svg', 'b', '<defs><linearGradient id="grad"/><clipPath id="clip"/></defs>');
    expect(collectSvgIds(a.svg)).toEqual(['grad']);
    expect(findInternalIdCollisions([a, b])).toEqual(['grad']);
  });

  it('prefixes internal IDs with SVGO prefixIds', () => {
    const output = prefixSvgInternalIds(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="10" height="10" fill="url(#g)"/></svg>',
      'icon',
    );
    expect(output).toMatch(/id="icon/);
    expect(output).not.toContain('id="g"');
    expect(output).toMatch(/url\(#icon/);
  });

  it('renders a preview sheet with <use> references', () => {
    const built = buildSprite(ICONS, DEFAULT_SPRITE_OPTIONS);
    const preview = buildSpritePreview(built.symbols, built.sprite);
    expect(preview).toContain('<svg');
    expect(preview).toContain('href="#star"');
    expect(preview).toContain('href="#check"');
    expect(preview).toContain('<symbol');
    expect(buildSpritePreview([], built.sprite)).toBe('');
  });

  it('builds HTML, React and CSS usage snippets', () => {
    const built = buildSprite(ICONS, DEFAULT_SPRITE_OPTIONS);
    const usage = buildSpriteUsage(built.symbols, 'icons.svg');
    expect(usage.html).toContain('href="icons.svg#star"');
    expect(usage.html).toMatch(/^\s+check$/m);
    expect(usage.react).toContain('/sprite.svg#');
    expect(usage.css).toContain('.icon');
    expect(usage.css).toContain('fill: currentColor');
  });
});
