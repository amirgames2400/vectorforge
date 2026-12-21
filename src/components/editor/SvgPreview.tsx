import type { CSSProperties, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Spinner } from '@/components/common/primitives';
import { useSvgObjectUrl } from '@/hooks/useSvgObjectUrl';
import { cn } from '@/utils/misc';

export type PreviewBackground = 'checker' | 'light' | 'dark' | 'custom';

/**
 * Render sanitized SVG markup through an <img> and a short-lived blob URL.
 * Falls back to a spinner while loading and an error notice if rendering fails.
 */
export function SvgImage({
  svg,
  alt,
  className,
  imgClassName,
  imgStyle,
  onLoaded,
  draggable = false,
}: {
  svg: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  imgStyle?: CSSProperties;
  onLoaded?: (dimensions: { width: number; height: number }) => void;
  draggable?: boolean;
}) {
  const { url, error, loading } = useSvgObjectUrl(svg);

  if (error) {
    return (
      <div className={cn('svg-preview__error', className)} role="alert">
        <AlertTriangle size={20} aria-hidden="true" />
        <span className="svg-preview__error-title">Preview unavailable</span>
        <span>{error}</span>
      </div>
    );
  }

  if (loading || !url) {
    return (
      <div className={cn('svg-preview__loading', className)} role="status" aria-label="Rendering preview">
        <Spinner large />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className={cn('svg-image', imgClassName)}
      style={imgStyle}
      draggable={draggable}
      decoding="async"
      onLoad={(event) => {
        const image = event.currentTarget;
        onLoaded?.({ width: image.naturalWidth, height: image.naturalHeight });
      }}
    />
  );
}

interface SvgPreviewProps {
  svg: string | null | undefined;
  alt: string;
  background?: PreviewBackground;
  customBackground?: string;
  checkerboard?: boolean;
  className?: string;
  /** Extra overlay content positioned over the artwork. */
  children?: ReactNode;
  onLoaded?: (dimensions: { width: number; height: number }) => void;
}

export function backgroundStyle(
  background: PreviewBackground,
  customBackground: string,
  checkerboard = true,
): CSSProperties {
  switch (background) {
    case 'light':
      return { background: '#f6f7fb' };
    case 'dark':
      return { background: '#10131b' };
    case 'custom':
      return { background: customBackground };
    case 'checker':
    default:
      if (checkerboard) return {};
      return { background: 'var(--surface-elevated)' };
  }
}

/** Preview a sanitized SVG on a chosen background. Used by most tools. */
export function SvgPreview({
  svg,
  alt,
  background = 'checker',
  customBackground = '#7967f5',
  checkerboard = true,
  className,
  children,
  onLoaded,
}: SvgPreviewProps) {
  const style = backgroundStyle(background, customBackground, checkerboard);
  const isChecker = background === 'checker' && checkerboard;
  return (
    <div
      className={cn('svg-preview', isChecker && 'bg-checker', className)}
      style={style}
      data-background={background}
    >
      <SvgImage
        svg={svg}
        alt={alt}
        className="svg-preview__image"
        imgClassName="svg-preview__image"
        onLoaded={onLoaded}
      />
      {children}
    </div>
  );
}
