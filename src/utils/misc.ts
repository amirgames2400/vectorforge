/** Join truthy class names. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/** Base name without the final extension. */
export function baseName(filename: string): string {
  const clean = filename.split(/[\\/]/).pop() ?? filename;
  return clean.replace(/\.[^.]+$/, '') || 'image';
}

/** Ensure a download name ends in .svg (or another extension). */
export function withExtension(filename: string, extension: string): string {
  const clean = filename.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim() || 'image';
  const normalized = extension.startsWith('.') ? extension : `.${extension}`;
  return clean.toLowerCase().endsWith(normalized.toLowerCase()) ? clean : `${clean}${normalized}`;
}

/** Convert a filename into a valid, readable XML id fragment. */
export function slugifyId(value: string, fallback = 'icon'): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
  const candidate = slug || fallback;
  return /^[0-9]/.test(candidate) ? `${fallback}-${candidate}` : candidate;
}

/** Return a name that is not present in `used`, appending -2, -3, ... */
export function uniqueName(name: string, used: Set<string>): string {
  if (!used.has(name)) return name;
  const base = name.replace(/-(\d+)$/, '');
  let counter = 2;
  let candidate = `${base}-${counter}`;
  while (used.has(candidate)) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

export function uniqueId(prefix = 'f'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

/** Compare content without holding references. Used to avoid duplicate workspace entries. */
export function sameFile(a: { name: string; content: string }, b: { name: string; content: string }): boolean {
  return a.name === b.name && a.content === b.content;
}
