import { useEffect, useMemo, useState } from 'react';
import { sanitizeSvg } from '@/services/svg/sanitize';

export interface SvgRenderState {
  /** Blob URL for the sanitized SVG, or null while loading / on error. */
  url: string | null;
  sanitized: string | null;
  removed: string[];
  error: string | null;
  loading: boolean;
}

interface PreparedSvg {
  sanitized: string | null;
  removed: string[];
  error: string | null;
}

/**
 * Sanitize SVG text and turn it into a short-lived blob URL for safe <img> rendering.
 * Scripts never execute because the markup is loaded as an image, not injected into the DOM.
 */
export function useSvgObjectUrl(svg: string | null | undefined): SvgRenderState {
  const prepared = useMemo<PreparedSvg>(() => {
    if (svg === null || svg === undefined) return { sanitized: null, removed: [], error: null };
    const result = sanitizeSvg(svg);
    if (!result.ok) {
      return { sanitized: null, removed: result.removed, error: result.error ?? 'Invalid SVG.' };
    }
    return { sanitized: result.svg, removed: result.removed, error: null };
  }, [svg]);

  const [current, setCurrent] = useState<{ source: string; url: string } | null>(null);

  useEffect(() => {
    if (!prepared.sanitized) {
      setCurrent(null);
      return;
    }
    const url = URL.createObjectURL(new Blob([prepared.sanitized], { type: 'image/svg+xml' }));
    setCurrent({ source: prepared.sanitized, url });
    return () => URL.revokeObjectURL(url);
  }, [prepared.sanitized]);

  const url = current && prepared.sanitized === current.source ? current.url : null;

  return {
    url,
    sanitized: prepared.sanitized,
    removed: prepared.removed,
    error: prepared.error,
    loading: Boolean(prepared.sanitized) && url === null,
  };
}
