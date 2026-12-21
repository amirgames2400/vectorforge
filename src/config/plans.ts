import type { Plan } from '@/types';

export interface PlanLimits {
  /** Maximum number of valid files that can be loaded into one tool at a time. */
  batchSize: number;
  /** Maximum accepted SVG file size in bytes. */
  maxFileBytes: number;
  /** Maximum width/height for raster exports. */
  maxOutputDimension: number;
  /** Largest allowed raster area in pixels (protects against browser crashes). */
  maxOutputPixels: number;
  exportFormats: readonly ('png' | 'webp' | 'jpeg')[];
  maxScale: number;
}

export interface PlanDefinition {
  id: Plan;
  name: string;
  price: number;
  period: string;
  tagline: string;
  limits: PlanLimits;
}

export const PRO_PRICE = 4.99;
/** Each Pro purchase covers this many days; renewing adds days to the expiry. */
export const PRO_BILLING_DAYS = 30;

export const PLANS: Record<Plan, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'forever',
    tagline: 'Everything you need for everyday SVG work.',
    limits: {
      batchSize: 3,
      maxFileBytes: 2 * 1024 * 1024,
      maxOutputDimension: 2048,
      maxOutputPixels: 4096 * 4096,
      exportFormats: ['png'],
      maxScale: 2,
    },
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: PRO_PRICE,
    period: 'per 30 days',
    tagline: 'Advanced controls and larger batches for production work.',
    limits: {
      batchSize: 25,
      maxFileBytes: 10 * 1024 * 1024,
      maxOutputDimension: 4096,
      maxOutputPixels: 4096 * 4096,
      exportFormats: ['png', 'webp', 'jpeg'],
      maxScale: 4,
    },
  },
};

export const FREE_PLAN = PLANS.free;
export const PRO_PLAN = PLANS.pro;

/** Feature labels used by the upgrade dialog so every gate explains itself. */
export const PRO_FEATURES = {
  optimizerControls: 'Advanced optimization controls',
  batchSize: 'Larger batch processing',
  spriteTools: 'Advanced sprite builder options',
  colorTools: 'Advanced color editing',
  exportFormats: 'WebP and JPEG export',
  inspector: 'Accessibility audits and structure export',
} as const;

export interface PlanComparisonRow {
  label: string;
  free: string;
  pro: string;
  highlight?: boolean;
}

export const PLAN_COMPARISON: PlanComparisonRow[] = [
  { label: 'SVG optimizer', free: '3 presets', pro: 'Presets + 14 plugin controls', highlight: true },
  { label: 'Files per batch', free: 'Up to 3', pro: 'Up to 25', highlight: true },
  { label: 'Maximum file size', free: '2 MB', pro: '10 MB' },
  { label: 'SVG preview', free: 'Zoom, pan, backgrounds', pro: 'Zoom, pan, backgrounds' },
  { label: 'Sprite builder', free: 'Symbol IDs and reordering', pro: 'ID prefixes, titles, icon optimization, minified output', highlight: true },
  { label: 'Color editor', free: 'Palette detection, replace, undo', pro: 'HSL controls and palette export (CSS / JSON)', highlight: true },
  { label: 'SVG to PNG', free: 'Up to 2× and 2048 px', pro: 'PNG, WebP, JPEG up to 4× and 4096 px', highlight: true },
  { label: 'Inspector', free: 'Source, structure, metadata', pro: 'Accessibility audit and JSON structure export', highlight: true },
  { label: 'Processing', free: '100% in your browser', pro: '100% in your browser' },
  { label: 'Account required', free: 'No — every tool works signed out', pro: 'Yes — to hold and restore Pro across devices' },
];
