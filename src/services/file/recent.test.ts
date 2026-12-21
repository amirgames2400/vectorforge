import { beforeEach, describe, expect, it } from 'vitest';
import type { RecentFile } from '@/types';
import {
  addRecentFile,
  loadRecentFiles,
  persistRecentFiles,
  RECENT_LIMIT,
  RECENT_MAX_CHARS,
  RECENT_STORAGE_KEY,
} from './recent';

const file = (name: string, content = `<svg xmlns="http://www.w3.org/2000/svg"><title>${name}</title></svg>`): RecentFile => ({
  id: `id-${name}`,
  name,
  size: content.length,
  content,
  addedAt: 1_700_000_000_000,
});

describe('addRecentFile', () => {
  it('adds new files to the front', () => {
    const result = addRecentFile([file('a.svg')], file('b.svg'));
    expect(result.map((item) => item.name)).toEqual(['b.svg', 'a.svg']);
  });

  it('replaces an existing file with the same name and content', () => {
    const original = file('a.svg');
    const updated = { ...original, addedAt: original.addedAt + 1000 };
    const result = addRecentFile([original, file('b.svg')], updated);
    expect(result).toHaveLength(2);
    expect(result[0]?.addedAt).toBe(updated.addedAt);
  });

  it('keeps different content under the same name', () => {
    const result = addRecentFile([file('a.svg', '<svg>A</svg>')], file('a.svg', '<svg>B</svg>'));
    expect(result).toHaveLength(2);
  });

  it(`caps the list at ${RECENT_LIMIT} files`, () => {
    let list: RecentFile[] = [];
    for (let index = 0; index < 12; index += 1) {
      list = addRecentFile(list, file(`file-${index}.svg`));
    }
    expect(list).toHaveLength(RECENT_LIMIT);
    expect(list[0]?.name).toBe('file-11.svg');
    expect(list.some((item) => item.name === 'file-0.svg')).toBe(false);
  });

  it('skips files larger than the character budget', () => {
    const huge = file('huge.svg', 'x'.repeat(RECENT_MAX_CHARS + 1));
    const existing = [file('small.svg')];
    expect(addRecentFile(existing, huge)).toBe(existing);
  });

  it('drops older entries once the total character budget is reached', () => {
    const chunk = 'y'.repeat(Math.floor(RECENT_MAX_CHARS / 2) + 10);
    let list: RecentFile[] = [];
    list = addRecentFile(list, file('one.svg', chunk));
    list = addRecentFile(list, file('two.svg', chunk));
    list = addRecentFile(list, file('three.svg', 'small'));
    expect(list.map((item) => item.name)).toEqual(['three.svg', 'two.svg']);
  });
});

describe('persistRecentFiles & loadRecentFiles', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips recent files through localStorage', () => {
    const files = [file('a.svg'), file('b.svg')];
    expect(persistRecentFiles(files)).toBe(true);
    expect(localStorage.getItem(RECENT_STORAGE_KEY)).toBeTruthy();
    expect(loadRecentFiles()).toEqual(files);
  });

  it('returns an empty array when nothing is stored', () => {
    expect(loadRecentFiles()).toEqual([]);
  });

  it('ignores malformed or foreign values', () => {
    localStorage.setItem(RECENT_STORAGE_KEY, '{not json');
    expect(loadRecentFiles()).toEqual([]);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify([{ name: 'a.svg' }, file('b.svg')]));
    expect(loadRecentFiles().map((item) => item.name)).toEqual(['b.svg']);
  });

  it('never returns more than the limit', () => {
    const files = Array.from({ length: 12 }, (_, index) => file(`f-${index}.svg`));
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(files));
    expect(loadRecentFiles()).toHaveLength(RECENT_LIMIT);
  });

  it('persists only the newest entries', () => {
    const files = Array.from({ length: 12 }, (_, index) => file(`f-${index}.svg`));
    persistRecentFiles(files);
    const stored = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) ?? '[]') as RecentFile[];
    expect(stored).toHaveLength(RECENT_LIMIT);
  });
});
