import { formatBytes } from '@/utils/format';
import { parseSvg } from '../svg/parse';

export interface ReadSvgResult {
  name: string;
  size: number;
  content: string;
  error?: string;
}

export function isSvgFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.svg') || file.type === 'image/svg+xml';
}

export function validateSvgText(content: string): { ok: boolean; error?: string } {
  if (!content.trim()) return { ok: false, error: 'This file is empty.' };
  if (content.includes('\u0000')) {
    return { ok: false, error: 'This file appears to contain binary data, not SVG text.' };
  }
  const { error } = parseSvg(content);
  if (error) return { ok: false, error };
  return { ok: true };
}

function fileTypeError(name: string): string {
  if (name.toLowerCase().endsWith('.svgz')) {
    return 'Compressed .svgz files are not supported. Uncompress the file and try again.';
  }
  return 'This is not an SVG file. Choose a file with the .svg extension.';
}

/**
 * Read and validate one file. The file is never uploaded anywhere. Oversized
 * files are rejected before their content is read to avoid memory pressure.
 */
export async function readSvgFile(file: File, maxBytes: number): Promise<ReadSvgResult> {
  const name = file.name || 'untitled.svg';
  if (!isSvgFile(file)) {
    return { name, size: file.size, content: '', error: fileTypeError(name) };
  }
  if (file.size === 0) {
    return { name, size: 0, content: '', error: 'This file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      name,
      size: file.size,
      content: '',
      error: `This file is ${formatBytes(file.size)}, which is larger than the ${formatBytes(
        maxBytes,
        0,
      )} limit.`,
    };
  }

  let content: string;
  try {
    content = await file.text();
  } catch {
    return { name, size: file.size, content: '', error: 'The file could not be read.' };
  }

  const validation = validateSvgText(content);
  if (!validation.ok) {
    return { name, size: file.size, content, error: validation.error };
  }
  return { name, size: file.size, content };
}

export async function readSvgFiles(files: File[], maxBytes: number): Promise<ReadSvgResult[]> {
  const results: ReadSvgResult[] = [];
  for (const file of files) {
    results.push(await readSvgFile(file, maxBytes));
  }
  return results;
}
