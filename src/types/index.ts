export type Plan = 'free' | 'pro';

export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

/** A file that lives in the in-memory workspace. Content is never sent to a server. */
export interface SvgFile {
  id: string;
  name: string;
  /** Byte length of the original file. */
  size: number;
  /** Raw SVG text. Empty when a file was rejected before reading (e.g. too large). */
  content: string;
  addedAt: number;
  /** Present when the file failed validation. Such files are shown but not processed. */
  error?: string;
}

export interface RecentFile {
  id: string;
  name: string;
  size: number;
  content: string;
  addedAt: number;
}

export interface SvgDimensions {
  /** Numeric width from the root element, if it is absolute. */
  width: number | null;
  /** Numeric height from the root element, if it is absolute. */
  height: number | null;
  widthAttr: string | null;
  heightAttr: string | null;
  viewBox: string | null;
  viewBoxWidth: number | null;
  viewBoxHeight: number | null;
  /** Width used for layout when no absolute size is present. */
  effectiveWidth: number;
  effectiveHeight: number;
  hasIntrinsicSize: boolean;
}

export interface SanitizeResult {
  ok: boolean;
  svg: string;
  removed: string[];
  error?: string;
}

export type OptimizerPreset = 'safe' | 'balanced' | 'aggressive';

export interface OptimizerSettings {
  preset: OptimizerPreset;
  precision: number;
  multipass: boolean;
  pretty: boolean;
  removeComments: boolean;
  removeMetadata: boolean;
  removeTitle: boolean;
  removeDesc: boolean;
  cleanupIds: boolean;
  collapseGroups: boolean;
  mergePaths: boolean;
  convertShapeToPath: boolean;
  removeHiddenElems: boolean;
  removeUselessStrokeAndFill: boolean;
  sortAttrs: boolean;
  minifyStyles: boolean;
  removeDimensions: boolean;
  removeXMLNS: boolean;
}

export interface OptimizeResult {
  fileId: string;
  data: string;
  originalSize: number;
  optimizedSize: number;
  durationMs: number;
  error?: string;
}

export interface ColorEntry {
  /** Stable normalized key, e.g. #ff0000 or rgba(255,0,0,0.5). */
  key: string;
  hex: string;
  r: number;
  g: number;
  b: number;
  a: number;
  count: number;
}

export type ExportFormat = 'png' | 'webp' | 'jpeg';

export interface ConversionSettings {
  format: ExportFormat;
  scale: number;
  maintainAspect: boolean;
  customWidth: number;
  customHeight: number;
  background: 'transparent' | 'white' | 'dark' | 'custom';
  customBackground: string;
  quality: number;
}

export interface ConversionResult {
  fileId: string;
  blob: Blob;
  width: number;
  height: number;
  filename: string;
  bytes: number;
  durationMs: number;
  error?: string;
}

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface ToastInput {
  title?: string;
  message: string;
  tone?: ToastTone;
  duration?: number;
}

export interface ToastItem extends ToastInput {
  id: string;
  tone: ToastTone;
}
