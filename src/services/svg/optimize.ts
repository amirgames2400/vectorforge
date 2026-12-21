import { optimize, type Config, type PresetDefaultOverrides } from 'svgo/browser';
import type { OptimizeResult, OptimizerPreset, OptimizerSettings } from '@/types';
import { sanitizeSvg } from './sanitize';

export interface PresetInfo {
  id: OptimizerPreset;
  label: string;
  description: string;
}

export const OPTIMIZER_PRESETS: PresetInfo[] = [
  {
    id: 'safe',
    label: 'Safe',
    description: 'Removes comments and metadata but keeps IDs, styles, groups, and viewBox intact.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    description: 'The recommended preset. Cleans up numbers, IDs, groups, and paths for everyday use.',
  },
  {
    id: 'aggressive',
    label: 'Aggressive',
    description: 'Two optimization passes with tighter precision. Best for icons you have already reviewed.',
  },
];

export function presetDefaults(preset: OptimizerPreset): OptimizerSettings {
  const common: OptimizerSettings = {
    preset,
    precision: 3,
    multipass: false,
    pretty: false,
    removeComments: true,
    removeMetadata: true,
    removeTitle: false,
    removeDesc: false,
    cleanupIds: true,
    collapseGroups: true,
    mergePaths: true,
    convertShapeToPath: true,
    removeHiddenElems: true,
    removeUselessStrokeAndFill: true,
    sortAttrs: true,
    minifyStyles: true,
    removeDimensions: false,
    removeXMLNS: false,
  };

  if (preset === 'safe') {
    return {
      ...common,
      precision: 4,
      cleanupIds: false,
      collapseGroups: false,
      mergePaths: false,
      convertShapeToPath: false,
      removeHiddenElems: false,
      removeUselessStrokeAndFill: false,
      minifyStyles: false,
    };
  }
  if (preset === 'aggressive') {
    return {
      ...common,
      precision: 2,
      multipass: true,
    };
  }
  return common;
}

export const DEFAULT_OPTIMIZER_SETTINGS = presetDefaults('balanced');

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function buildConfig(settings: OptimizerSettings): Config {
  const enabled = (value: boolean): {} | false => (value ? {} : false);
  const overrides = {
    removeComments: enabled(settings.removeComments),
    removeMetadata: enabled(settings.removeMetadata),
    removeDesc: enabled(settings.removeDesc),
    cleanupIds: enabled(settings.cleanupIds),
    collapseGroups: enabled(settings.collapseGroups),
    mergePaths: enabled(settings.mergePaths),
    convertShapeToPath: enabled(settings.convertShapeToPath),
    removeHiddenElems: enabled(settings.removeHiddenElems),
    removeUselessStrokeAndFill: enabled(settings.removeUselessStrokeAndFill),
    sortAttrs: enabled(settings.sortAttrs),
    minifyStyles: enabled(settings.minifyStyles),
    // Keep embedded CSS in place in the safe preset so selectors and
    // pseudo-classes are not rewritten.
    inlineStyles: settings.preset === 'safe' ? false : {},
    mergeStyles: settings.preset === 'safe' ? false : {},
  } as unknown as PresetDefaultOverrides;

  const plugins: NonNullable<Config['plugins']> = [
    { name: 'preset-default', params: { overrides } },
    'removeScripts',
  ];

  if (settings.removeTitle) plugins.push('removeTitle');
  if (settings.removeDimensions) plugins.push('removeDimensions');
  if (settings.removeXMLNS) plugins.push('removeXMLNS');

  return {
    floatPrecision: Math.min(6, Math.max(0, settings.precision)),
    multipass: settings.multipass,
    js2svg: { pretty: settings.pretty, indent: 2 },
    plugins,
  };
}

/**
 * Optimize an SVG string with SVGO. Input is sanitized first so unsafe markup
 * can never survive the optimization step.
 */
export function optimizeSvg(source: string, settings: OptimizerSettings): OptimizeResult {
  const started = performance.now();
  const originalSize = byteLength(source);
  const clean = sanitizeSvg(source);
  if (!clean.ok) {
    return {
      fileId: '',
      data: '',
      originalSize,
      optimizedSize: 0,
      durationMs: performance.now() - started,
      error: clean.error ?? 'The SVG could not be read.',
    };
  }

  try {
    const result = optimize(clean.svg, buildConfig(settings));
    const data = result.data;
    return {
      fileId: '',
      data,
      originalSize,
      optimizedSize: byteLength(data),
      durationMs: performance.now() - started,
    };
  } catch (error) {
    return {
      fileId: '',
      data: '',
      originalSize,
      optimizedSize: 0,
      durationMs: performance.now() - started,
      error:
        error instanceof Error
          ? `SVGO could not optimize this file: ${error.message}`
          : 'SVGO could not optimize this file.',
    };
  }
}
