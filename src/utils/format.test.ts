import { describe, expect, it } from 'vitest';
import {
  clamp,
  formatBytes,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  pluralize,
  reductionPercent,
  truncateMiddle,
} from './format';
import { baseName, cn, sameFile, slugifyId, uniqueId, uniqueName, withExtension } from './misc';

describe('format helpers', () => {
  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
    expect(formatBytes(-1)).toBe('—');
    expect(formatBytes(Number.NaN)).toBe('—');
  });

  it('computes reduction percentages', () => {
    expect(reductionPercent(100, 60)).toBe(40);
    expect(reductionPercent(100, 130)).toBe(-30);
    expect(reductionPercent(0, 10)).toBe(0);
    expect(formatPercent(33.333)).toBe('+33.3%');
    expect(formatPercent(-12.5)).toBe('-12.5%');
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe('—');
  });

  it('formats numbers and plurals', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(pluralize(1, 'file')).toBe('1 file');
    expect(pluralize(0, 'file')).toBe('0 files');
    expect(pluralize(2, 'class', 'classes')).toBe('2 classes');
    expect(pluralize(1, 'class', 'classes')).toBe('1 class');
  });

  it('reports relative times', () => {
    const now = Date.now();
    expect(formatRelativeTime(now + 1000)).toBe('just now');
    expect(formatRelativeTime(now - 5 * 60_000)).toBe('5 min ago');
    expect(formatRelativeTime(now - 3 * 3_600_000)).toBe('3 hr ago');
    expect(formatRelativeTime(now - 2 * 86_400_000)).toBe('2 days ago');
    expect(formatRelativeTime(now - 10 * 86_400_000)).toMatch(/\d{4}/);
  });

  it('clamps and truncates', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
    expect(truncateMiddle('short', 10)).toBe('short');
    const truncated = truncateMiddle('abcdefghijklmnopqrstuvwxyz', 11);
    expect(truncated).toContain('…');
    expect(truncated.length).toBeLessThanOrEqual(11);
  });
});

describe('misc helpers', () => {
  it('joins class names', () => {
    expect(cn('a', false, 'b', null, undefined, 'c')).toBe('a b c');
  });

  it('extracts base names', () => {
    expect(baseName('icon.svg')).toBe('icon');
    expect(baseName('folder/my.icon.svg')).toBe('my.icon');
    expect(baseName('C:\\assets\\logo.SVG')).toBe('logo');
    expect(baseName('.svg')).toBe('image');
  });

  it('normalizes download extensions', () => {
    expect(withExtension('icon', '.svg')).toBe('icon.svg');
    expect(withExtension('icon.SVG', 'svg')).toBe('icon.SVG');
    expect(withExtension('a/b:c', '.png')).toBe('a-b-c.png');
    expect(withExtension('   ', '.png')).toBe('image.png');
  });

  it('slugifies XML IDs', () => {
    expect(slugifyId('My Icon!')).toBe('my-icon');
    expect(slugifyId('  spaces  ')).toBe('spaces');
    expect(slugifyId('!!!')).toBe('icon');
    expect(slugifyId('!!!', 'fallback')).toBe('fallback');
    expect(slugifyId('123')).toBe('icon-123');
    expect(slugifyId('arrow-left', 'x')).toBe('arrow-left');
  });

  it('generates unique names in a set', () => {
    const used = new Set<string>(['icon']);
    expect(uniqueName('icon', used)).toBe('icon-2');
    used.add('icon-2');
    expect(uniqueName('icon', used)).toBe('icon-3');
    expect(uniqueName('icon-2', used)).toBe('icon-3');
    expect(uniqueName('fresh', used)).toBe('fresh');
  });

  it('creates unique IDs', () => {
    const a = uniqueId('vf');
    const b = uniqueId('vf');
    expect(a).not.toBe(b);
    expect(a).toMatch(/^vf_[a-z0-9]+_[a-z0-9]+$/i);
  });

  it('compares files by name and content', () => {
    expect(sameFile({ name: 'a.svg', content: 'x' }, { name: 'a.svg', content: 'x' })).toBe(true);
    expect(sameFile({ name: 'a.svg', content: 'x' }, { name: 'b.svg', content: 'x' })).toBe(false);
    expect(sameFile({ name: 'a.svg', content: 'x' }, { name: 'a.svg', content: 'y' })).toBe(false);
  });
});
