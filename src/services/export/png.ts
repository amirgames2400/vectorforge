import type { ExportFormat } from '@/types';
import { parseSvg, serializeSvgElement, setRootDimensions } from '../svg/parse';
import { sanitizeSvg } from '../svg/sanitize';

export const MAX_CANVAS_DIMENSION = 8192;
export const MAX_CANVAS_PIXELS = 16_777_216;

export const FORMAT_MIME: Record<ExportFormat, string> = {
  png: 'image/png',
  webp: 'image/webp',
  jpeg: 'image/jpeg',
};

export const FORMAT_EXTENSION: Record<ExportFormat, string> = {
  png: 'png',
  webp: 'webp',
  jpeg: 'jpg',
};

export interface RasterOptions {
  width: number;
  height: number;
  format: ExportFormat;
  /** 0–1 for JPEG and WebP. Ignored for PNG. */
  quality: number;
  /** CSS color, or null for transparency. */
  background: string | null;
}

/** Returns a human-readable error when the requested size cannot be rasterized. */
export function validateRasterSize(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return 'Output dimensions must be at least 1 × 1 pixels.';
  }
  if (width > MAX_CANVAS_DIMENSION || height > MAX_CANVAS_DIMENSION) {
    return `Output dimensions cannot exceed ${MAX_CANVAS_DIMENSION} pixels per side.`;
  }
  if (width * height > MAX_CANVAS_PIXELS) {
    return 'The requested output is too large to rasterize in a browser canvas (over 16 megapixels).';
  }
  return null;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(
        new Error(
          'The browser could not render this SVG. It may contain unsupported features or malformed artwork.',
        ),
      );
    image.src = url;
  });
}

/**
 * Rasterize an SVG to PNG, WebP, or JPEG using the HTML Canvas API.
 * The SVG is sanitized and rendered through an <img> element, so scripts never
 * execute in the page context.
 */
export async function rasterizeSvg(svg: string, options: RasterOptions): Promise<Blob> {
  const width = Math.round(options.width);
  const height = Math.round(options.height);
  const sizeError = validateRasterSize(width, height);
  if (sizeError) throw new Error(sizeError);

  const cleaned = sanitizeSvg(svg);
  if (!cleaned.ok) throw new Error(cleaned.error ?? 'The SVG could not be rendered.');

  // Make sure the SVG renders at an explicit viewport size inside the image.
  const withNamespace = parseSvg(cleaned.svg);
  let prepared = cleaned.svg;
  if (withNamespace.parsed) {
    // Parsing once more keeps the namespace and strips an XML prolog if present.
    prepared = serializeSvgElement(withNamespace.parsed.root);
  }
  prepared = setRootDimensions(prepared, width, height);

  const url = URL.createObjectURL(new Blob([prepared], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not create a 2D canvas context.');

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    const background = options.format === 'jpeg' && !options.background ? '#ffffff' : options.background;
    if (background) {
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, FORMAT_MIME[options.format], options.quality);
    });
    if (!blob) throw new Error('The browser failed to encode the image. Try smaller dimensions.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
