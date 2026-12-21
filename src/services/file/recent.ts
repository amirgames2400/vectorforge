import type { RecentFile } from '@/types';
import { readStorage, writeStorage } from '@/utils/storage';
import { sameFile } from '@/utils/misc';

export const RECENT_STORAGE_KEY = 'vf.recent.v1';
export const RECENT_LIMIT = 8;
/** Keep localStorage usage bounded (roughly 320k characters). */
export const RECENT_MAX_CHARS = 320_000;

function isRecentFile(value: unknown): value is RecentFile {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.size === 'number' &&
    typeof item.content === 'string' &&
    typeof item.addedAt === 'number'
  );
}

export function loadRecentFiles(): RecentFile[] {
  const stored = readStorage<unknown>(RECENT_STORAGE_KEY, []);
  if (!Array.isArray(stored)) return [];
  return stored.filter(isRecentFile).slice(0, RECENT_LIMIT);
}

export function persistRecentFiles(files: RecentFile[]): boolean {
  return writeStorage(RECENT_STORAGE_KEY, files.slice(0, RECENT_LIMIT));
}

export function addRecentFile(existing: RecentFile[], file: RecentFile): RecentFile[] {
  if (file.content.length > RECENT_MAX_CHARS) return existing;
  const withoutDuplicate = existing.filter((item) => !sameFile(item, file));
  const next = [file, ...withoutDuplicate];
  const trimmed: RecentFile[] = [];
  let totalChars = 0;
  for (const item of next) {
    if (trimmed.length >= RECENT_LIMIT) break;
    if (totalChars + item.content.length > RECENT_MAX_CHARS) continue;
    trimmed.push(item);
    totalChars += item.content.length;
  }
  return trimmed;
}
