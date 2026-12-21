import { withExtension } from '@/utils/misc';

export function safeDownloadName(name: string, extension: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim();
  return withExtension(cleaned || 'vectorforge', extension);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(text: string, filename: string, mime = 'image/svg+xml'): void {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);
}

export interface ZipEntry {
  name: string;
  data: string | Blob;
  /** Store without compression (useful for already-compressed PNG/WebP files). */
  store?: boolean;
}

function uniqueEntryName(name: string, used: Set<string>): string {
  if (!used.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : '';
  let counter = 2;
  let candidate = `${base}-${counter}${extension}`;
  while (used.has(candidate)) {
    counter += 1;
    candidate = `${base}-${counter}${extension}`;
  }
  return candidate;
}

/** Bundle multiple results into a single ZIP and trigger a download. */
export async function downloadZip(entries: ZipEntry[], zipName: string): Promise<void> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  for (const entry of entries) {
    const name = uniqueEntryName(entry.name, used);
    used.add(name);
    zip.file(name, entry.data, {
      binary: typeof entry.data !== 'string',
      compression: entry.store ? 'STORE' : 'DEFLATE',
      compressionOptions: entry.store ? undefined : { level: 6 },
    });
  }
  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
  downloadBlob(blob, safeDownloadName(zipName, '.zip'));
}
