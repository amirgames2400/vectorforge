import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  FileWarning,
  ImageDown,
  Info,
  TriangleAlert,
} from 'lucide-react';
import type { ConversionResult, ExportFormat } from '@/types';
import { getTool } from '@/content/tools';
import { PRO_FEATURES } from '@/config/plans';
import { usePlan } from '@/contexts/PlanContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useStatus } from '@/contexts/StatusContext';
import { useToast } from '@/contexts/ToastContext';
import { useToolFiles } from '@/hooks/useToolFiles';
import { ToolShell } from '@/components/layout/ToolShell';
import { ToolFilesPanel } from '@/components/files/ToolFilesPanel';
import { ToolOnboarding } from '@/components/files/ToolOnboarding';
import { WorkspaceFilePicker } from '@/components/files/WorkspaceFilePicker';
import { Button } from '@/components/common/Button';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { Toggle } from '@/components/common/Toggle';
import { Notice, Spinner, Stat } from '@/components/common/primitives';
import { ProGate, ProPill, ProUpsell } from '@/components/common/ProGate';
import { SvgPreview, type PreviewBackground } from '@/components/editor/SvgPreview';
import {
  FORMAT_EXTENSION,
  FORMAT_MIME,
  rasterizeSvg,
  validateRasterSize,
} from '@/services/export/png';
import { downloadBlob, downloadZip, safeDownloadName } from '@/services/export/download';
import { getSvgDimensions } from '@/services/svg/parse';
import { formatBytes, pluralize } from '@/utils/format';
import { baseName } from '@/utils/misc';

const TOOL = getTool('converter');
const FORMAT_FEATURE = PRO_FEATURES.exportFormats;
const SIZE_FEATURE = 'Larger exports (up to 4× and 4096 px)';

type SizeMode = 'scale' | 'custom';
type BackgroundOption = 'transparent' | 'white' | 'dark' | 'custom';

interface Progress {
  done: number;
  total: number;
}

type TargetResult = { width: number; height: number } | { error: string };

function targetDimensions(
  baseW: number,
  baseH: number,
  sizeMode: SizeMode,
  scale: number,
  customWidth: string,
  customHeight: string,
): TargetResult {
  let width: number;
  let height: number;
  if (sizeMode === 'scale') {
    width = Math.round(baseW * scale);
    height = Math.round(baseH * scale);
  } else {
    const w = Number(customWidth);
    const h = Number(customHeight);
    if (customWidth.trim() === '' || customHeight.trim() === '' || !Number.isFinite(w) || !Number.isFinite(h)) {
      return { error: 'Enter a width and height in pixels.' };
    }
    width = Math.round(w);
    height = Math.round(h);
  }
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return { error: 'Output dimensions must be at least 1 × 1 px.' };
  }
  return { width, height };
}

function backgroundHint(format: ExportFormat, background: BackgroundOption): string | null {
  if (format === 'jpeg' && background === 'transparent') {
    return 'JPEG has no transparency, so a white background is used.';
  }
  return null;
}

export function ConverterTool() {
  const toolFiles = useToolFiles();
  const { validFiles } = toolFiles;
  const { limits, plan, isPro, openUpgrade } = usePlan();
  const { settings: appSettings } = useSettings();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [sizeMode, setSizeMode] = useState<SizeMode>('scale');
  const [scale, setScale] = useState(2);
  const [aspectLocked, setAspectLocked] = useState(true);
  const [customWidth, setCustomWidth] = useState('512');
  const [customHeight, setCustomHeight] = useState('512');
  const [background, setBackground] = useState<BackgroundOption>('transparent');
  const [customBackground, setCustomBackground] = useState('#7967f5');
  const [customBackgroundDraft, setCustomBackgroundDraft] = useState('#7967f5');
  const [customBackgroundError, setCustomBackgroundError] = useState<string | null>(null);
  const [quality, setQuality] = useState(90);
  const [results, setResults] = useState<Record<string, ConversionResult>>({});
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);

  const seededFile = useRef<string | null>(null);
  const active = toolFiles.activeFile;
  const activeDims = useMemo(
    () => (active && !active.error ? getSvgDimensions(active.content) : null),
    [active],
  );

  // Clear results whenever an option changes so old exports are never mistaken for new ones.
  const settingsKey = `${format}|${sizeMode}|${scale}|${aspectLocked}|${customWidth}|${customHeight}|${background}|${customBackground}|${quality}`;
  useEffect(() => {
    setResults({});
    setProgress(null);
  }, [settingsKey]);

  // When switching to custom size (or to another file in custom mode), seed inputs from the artwork.
  useEffect(() => {
    if (sizeMode !== 'custom' || !activeDims || !active) return;
    if (seededFile.current === active.id) return;
    seededFile.current = active.id;
    const w = Math.max(1, Math.min(4096, Math.round(activeDims.effectiveWidth)));
    const h = Math.max(1, Math.min(4096, Math.round(activeDims.effectiveHeight)));
    setCustomWidth(String(w));
    setCustomHeight(String(h));
  }, [sizeMode, active, activeDims]);

  // JPEG cannot store transparency: switch away from transparent automatically.
  useEffect(() => {
    if (format === 'jpeg' && background === 'transparent') setBackground('white');
  }, [format, background]);

  // If a Pro subscription lapses, drop back to Free formats and scales.
  useEffect(() => {
    if (isPro) return;
    setFormat((previous) => (previous === 'png' ? previous : 'png'));
    setScale((previous) => Math.min(previous, limits.maxScale));
  }, [isPro, limits.maxScale]);

  useEffect(() => {
    if (!active) return;
    if (active.error) setStatus(`${active.name}: invalid SVG`, 'error');
    else setStatus(`Ready to convert ${active.name}`, 'idle', `${plan.name} plan`);
    // Only announce on file switches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolFiles.activeId]);

  const activeTarget = useMemo<TargetResult | null>(() => {
    if (!activeDims) return null;
    return targetDimensions(
      activeDims.effectiveWidth,
      activeDims.effectiveHeight,
      sizeMode,
      scale,
      customWidth,
      customHeight,
    );
  }, [activeDims, sizeMode, scale, customWidth, customHeight]);

  const targetError = activeTarget && 'error' in activeTarget ? activeTarget.error : null;
  const targetDims = activeTarget && !('error' in activeTarget) ? activeTarget : null;

  const limitError = useMemo(() => {
    if (!targetDims) return null;
    if (targetDims.width > limits.maxOutputDimension || targetDims.height > limits.maxOutputDimension) {
      return `Export size ${targetDims.width} × ${targetDims.height} px exceeds the ${plan.name} limit of ${limits.maxOutputDimension} px per side.${
        !isPro ? ' Pro exports up to 4096 px.' : ''
      }`;
    }
    return validateRasterSize(targetDims.width, targetDims.height);
  }, [targetDims, limits.maxOutputDimension, plan.name, isPro]);

  const blockingError = targetError ?? limitError;
  const activeResult = active ? results[active.id] : undefined;
  const completedResults = useMemo(
    () =>
      validFiles
        .map((file) => results[file.id])
        .filter((result): result is ConversionResult => Boolean(result && !result.error)),
    [validFiles, results],
  );

  const scaleLocked = (value: number) => value > limits.maxScale;

  const handleFormatChange = (value: ExportFormat) => {
    if ((value === 'webp' || value === 'jpeg') && !isPro) {
      openUpgrade(FORMAT_FEATURE);
      return;
    }
    setFormat(value);
  };

  const handleScaleChange = (value: number) => {
    if (scaleLocked(value)) {
      openUpgrade(SIZE_FEATURE);
      return;
    }
    setScale(value);
  };

  const handleWidthChange = (value: string) => {
    setCustomWidth(value);
    if (!aspectLocked || !activeDims) return;
    const numeric = Number(value);
    if (value.trim() !== '' && Number.isFinite(numeric) && numeric > 0 && activeDims.effectiveWidth > 0) {
      setCustomHeight(
        String(Math.max(1, Math.round((numeric * activeDims.effectiveHeight) / activeDims.effectiveWidth))),
      );
    }
  };

  const handleHeightChange = (value: string) => {
    setCustomHeight(value);
    if (!aspectLocked || !activeDims) return;
    const numeric = Number(value);
    if (value.trim() !== '' && Number.isFinite(numeric) && numeric > 0 && activeDims.effectiveHeight > 0) {
      setCustomWidth(
        String(Math.max(1, Math.round((numeric * activeDims.effectiveWidth) / activeDims.effectiveHeight))),
      );
    }
  };

  const commitCustomBackground = (value: string) => {
    setCustomBackgroundDraft(value);
    if (/^#[0-9a-fA-F]{6}$/.test(value.trim())) {
      setCustomBackground(value.trim());
      setCustomBackgroundError(null);
    } else {
      setCustomBackgroundError('Enter a 6-digit hex color, e.g. #7967f5.');
    }
  };

  const resolvedBackground = (): string | null => {
    switch (background) {
      case 'white':
        return '#ffffff';
      case 'dark':
        return '#10131b';
      case 'custom':
        return customBackground;
      case 'transparent':
      default:
        return null;
    }
  };

  const handleConvert = async () => {
    if (validFiles.length === 0 || converting) return;
    if (blockingError) {
      toast.error(blockingError);
      return;
    }
    setConverting(true);
    setResults({});
    setProgress({ done: 0, total: validFiles.length });
    setStatus(`Converting 0 of ${validFiles.length} files to ${format.toUpperCase()}…`, 'busy');

    const next: Record<string, ConversionResult> = {};
    const bg = resolvedBackground();
    const effectiveBg = format === 'jpeg' && !bg ? '#ffffff' : bg;
    let ok = 0;
    let failed = 0;
    let done = 0;

    for (const file of validFiles) {
      const started = performance.now();
      const base = getSvgDimensions(file.content);
      const target = targetDimensions(
        base.effectiveWidth,
        base.effectiveHeight,
        sizeMode,
        scale,
        customWidth,
        customHeight,
      );
      if ('error' in target) {
        next[file.id] = {
          fileId: file.id,
          blob: new Blob(),
          width: 0,
          height: 0,
          filename: '',
          bytes: 0,
          durationMs: 0,
          error: target.error,
        };
        failed += 1;
      } else {
        try {
          const blob = await rasterizeSvg(file.content, {
            width: target.width,
            height: target.height,
            format,
            quality: quality / 100,
            background: effectiveBg,
          });
          if (blob.type && blob.type !== FORMAT_MIME[format]) {
            throw new Error(
              `Your browser produced ${blob.type} instead of ${FORMAT_MIME[format]}. ${
                format === 'png' ? '' : 'Choose PNG or try another browser.'
              }`.trim(),
            );
          }
          const ext = FORMAT_EXTENSION[format];
          next[file.id] = {
            fileId: file.id,
            blob,
            width: target.width,
            height: target.height,
            filename: safeDownloadName(baseName(file.name), `.${ext}`),
            bytes: blob.size,
            durationMs: performance.now() - started,
          };
          ok += 1;
        } catch (error) {
          next[file.id] = {
            fileId: file.id,
            blob: new Blob(),
            width: target.width,
            height: target.height,
            filename: '',
            bytes: 0,
            durationMs: performance.now() - started,
            error: error instanceof Error ? error.message : 'The image could not be encoded.',
          };
          failed += 1;
        }
      }
      done += 1;
      setProgress({ done, total: validFiles.length });
      setStatus(
        done < validFiles.length
          ? `Converting ${done} of ${validFiles.length} files to ${format.toUpperCase()}…`
          : `Converted ${ok} of ${validFiles.length} files to ${format.toUpperCase()}`,
        failed > 0 && done === validFiles.length ? 'error' : done < validFiles.length ? 'busy' : 'success',
      );
      // Yield to the browser so the progress UI can paint between files.
      await new Promise((resolve) => window.setTimeout(resolve, 20));
    }

    setResults(next);
    setConverting(false);
    if (failed > 0) {
      toast.warning(`${pluralize(failed, 'file')} could not be converted. Check the result panel for details.`);
    } else {
      toast.success(
        `${pluralize(ok, `${format.toUpperCase()} image`)} ready to download.`,
        'Conversion complete',
      );
    }
  };

  const handleDownloadResult = (result: ConversionResult) => {
    if (result.error) return;
    downloadBlob(result.blob, result.filename);
    toast.success(`${result.filename} downloaded.`);
    setStatus(`Downloaded ${result.filename} (${formatBytes(result.bytes)})`, 'success');
  };

  const handleZip = async () => {
    if (completedResults.length === 0) return;
    try {
      await downloadZip(
        completedResults.map((result) => ({
          name: result.filename,
          data: result.blob,
          store: true,
        })),
        'vectorforge-images',
      );
      toast.success(`${pluralize(completedResults.length, 'image')} bundled into vectorforge-images.zip.`);
      setStatus('ZIP archive downloaded', 'success');
    } catch {
      toast.error('The ZIP archive could not be created. Try downloading images individually.');
    }
  };

  const previewBackground: PreviewBackground = background === 'transparent' ? 'checker' : 'custom';
  const previewCustomColor =
    background === 'white'
      ? '#ffffff'
      : background === 'dark'
        ? '#10131b'
        : background === 'custom'
          ? customBackground
          : '#ffffff';

  const headerConvertLabel = converting
    ? `Converting ${progress?.done ?? 0}/${progress?.total ?? validFiles.length}…`
    : `Convert${validFiles.length > 0 ? ` ${validFiles.length}` : ''}`;

  const actions = (
    <>
      <Button
        variant="primary"
        icon={ImageDown}
        onClick={() => {
          void handleConvert();
        }}
        disabled={validFiles.length === 0 || converting || Boolean(blockingError)}
        loading={converting}
        title={blockingError ?? 'Convert every valid file with the selected settings'}
      >
        {headerConvertLabel}
      </Button>
      <Button
        variant="secondary"
        icon={FileArchive}
        onClick={() => {
          void handleZip();
        }}
        disabled={completedResults.length === 0 || converting}
      >
        Download ZIP{completedResults.length > 0 ? ` (${completedResults.length})` : ''}
      </Button>
    </>
  );

  const aside = (
    <>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Format and size</h2>
        </div>
        <div className="panel__body">
          <div className="field">
            <span className="field__label" id="converter-format-label">
              <span className="field__label-text">
                Format {!isPro ? <ProPill label="WebP / JPEG" /> : null}
              </span>
            </span>
            {isPro ? (
              <SegmentedControl
                options={[
                  { value: 'png', label: 'PNG' },
                  { value: 'webp', label: 'WebP', title: 'Lossy or lossless WebP' },
                  { value: 'jpeg', label: 'JPEG', title: 'Smaller photographic files' },
                ]}
                value={format}
                onChange={(value) => handleFormatChange(value as ExportFormat)}
                ariaLabel="Export format"
                block
              />
            ) : (
              <>
                <SegmentedControl
                  options={[{ value: 'png', label: 'PNG' }]}
                  value="png"
                  onChange={(value) => handleFormatChange(value as ExportFormat)}
                  ariaLabel="Free export format"
                  block
                />
                <ProGate feature={FORMAT_FEATURE} compact>
                  <SegmentedControl
                    options={[
                      { value: 'webp', label: 'WebP', locked: true, title: 'WebP requires Pro' },
                      { value: 'jpeg', label: 'JPEG', locked: true, title: 'JPEG requires Pro' },
                    ]}
                    value={format}
                    onChange={(value) => handleFormatChange(value as ExportFormat)}
                    ariaLabel="Pro export formats"
                    block
                  />
                </ProGate>
              </>
            )}
          </div>

          <div className="field">
            <span className="field__label" id="converter-size-label">
              <span className="field__label-text">Size mode</span>
            </span>
            <SegmentedControl
              options={[
                { value: 'scale', label: 'Scale' },
                { value: 'custom', label: 'Custom size' },
              ]}
              value={sizeMode}
              onChange={(value) => setSizeMode(value as SizeMode)}
              ariaLabel="Size mode"
              block
            />
          </div>

          {sizeMode === 'scale' ? (
            <div className="field">
              <span className="field__label" id="converter-scale-label">
                <span className="field__label-text">
                  Scale factor {!isPro ? <ProPill label="3× / 4×" /> : null}
                </span>
                <span className="field__value">{scale}×</span>
              </span>
              {isPro ? (
                <SegmentedControl
                  options={[1, 2, 3, 4].map((value) => ({
                    value: String(value),
                    label: `${value}×`,
                    title: `${value}× the intrinsic size`,
                  }))}
                  value={String(scale)}
                  onChange={(value) => handleScaleChange(Number(value))}
                  ariaLabel="Scale factor"
                  block
                />
              ) : (
                <>
                  <SegmentedControl
                    options={[1, 2].map((value) => ({
                      value: String(value),
                      label: `${value}×`,
                      title: `${value}× the intrinsic size`,
                    }))}
                    value={String(scale)}
                    onChange={(value) => handleScaleChange(Number(value))}
                    ariaLabel="Free scale factors"
                    block
                  />
                  <ProGate feature={SIZE_FEATURE} compact>
                    <SegmentedControl
                      options={[3, 4].map((value) => ({
                        value: String(value),
                        label: `${value}×`,
                        locked: true,
                        title: `${value}× requires Pro`,
                      }))}
                      value={String(scale)}
                      onChange={(value) => handleScaleChange(Number(value))}
                      ariaLabel="Pro scale factors"
                      block
                    />
                  </ProGate>
                </>
              )}
              <span className="field__hint">
                {plan.name} plan supports scales up to {limits.maxScale}×
                {isPro ? '.' : ' — Pro adds 3× and 4×.'}
              </span>
            </div>
          ) : (
            <div className="field">
              <div className="field-row">
                <div className="field">
                  <label className="field__label" htmlFor="converter-width">
                    <span className="field__label-text">Width</span>
                    <span className="field__value">px</span>
                  </label>
                  <input
                    id="converter-width"
                    className="input input--mono"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={customWidth}
                    onChange={(event) => handleWidthChange(event.target.value)}
                    aria-invalid={Boolean(targetError)}
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="converter-height">
                    <span className="field__label-text">Height</span>
                    <span className="field__value">px</span>
                  </label>
                  <input
                    id="converter-height"
                    className="input input--mono"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={customHeight}
                    onChange={(event) => handleHeightChange(event.target.value)}
                    aria-invalid={Boolean(targetError)}
                  />
                </div>
              </div>
              <Toggle
                checked={aspectLocked}
                onChange={setAspectLocked}
                label="Lock aspect ratio"
                description="Derive the other side when you edit width or height."
              />
              <span className="field__hint">
                {activeDims
                  ? `Artwork size: ${Math.round(activeDims.effectiveWidth)} × ${Math.round(activeDims.effectiveHeight)} px. Max ${limits.maxOutputDimension} px per side on ${plan.name}.`
                  : `Max ${limits.maxOutputDimension} px per side on ${plan.name}.`}
              </span>
            </div>
          )}

          {!isPro ? (
            <ProUpsell
              feature={SIZE_FEATURE}
              text="export WebP and JPEG up to 4× and 4096 px per side."
            />
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Background and quality</h2>
        </div>
        <div className="panel__body">
          <div className="field">
            <label className="field__label" htmlFor="converter-background">
              <span className="field__label-text">Background</span>
            </label>
            <select
              id="converter-background"
              className="select select--sm"
              value={background}
              onChange={(event) => setBackground(event.target.value as BackgroundOption)}
            >
              <option value="transparent">Transparent</option>
              <option value="white">White (#ffffff)</option>
              <option value="dark">Dark (#10131b)</option>
              <option value="custom">Custom color</option>
            </select>
            {backgroundHint(format, background) ? (
              <span className="field__hint">{backgroundHint(format, background)}</span>
            ) : (
              <span className="field__hint">
                {background === 'transparent'
                  ? 'PNG and WebP keep alpha transparency.'
                  : 'The chosen color fills the full canvas behind the artwork.'}
              </span>
            )}
          </div>

          {background === 'custom' ? (
            <div className="field">
              <label className="field__label" htmlFor="converter-custom-background">
                <span className="field__label-text">Custom background color</span>
              </label>
              <div className="color-field">
                <label className="color-picker color-picker--sm" title="Pick a background color">
                  <input
                    type="color"
                    value={customBackground}
                    onChange={(event) => commitCustomBackground(event.target.value)}
                    aria-label="Pick a custom background color"
                  />
                  <span className="color-picker__swatch" style={{ background: customBackground }} />
                </label>
                <input
                  id="converter-custom-background"
                  className="input input--mono input--sm"
                  value={customBackgroundDraft}
                  onChange={(event) => commitCustomBackground(event.target.value)}
                  onBlur={() => {
                    if (customBackgroundError) {
                      setCustomBackgroundDraft(customBackground);
                      setCustomBackgroundError(null);
                    }
                  }}
                  aria-invalid={Boolean(customBackgroundError)}
                  spellCheck={false}
                  maxLength={7}
                />
              </div>
              {customBackgroundError ? (
                <span className="field__error">{customBackgroundError}</span>
              ) : null}
            </div>
          ) : null}

          <div className="field">
            <label className="field__label" htmlFor="converter-quality">
              <span className="field__label-text">Quality</span>
              <span className="field__value">{format === 'png' ? 'Lossless' : `${quality}%`}</span>
            </label>
            <input
              id="converter-quality"
              className="range"
              type="range"
              min={1}
              max={100}
              step={1}
              value={quality}
              disabled={format === 'png'}
              onChange={(event) => setQuality(Number(event.target.value))}
            />
            <span className="field__hint">
              {format === 'png'
                ? 'PNG is lossless, so the quality slider does not apply.'
                : 'Higher quality keeps more detail and produces larger files.'}
            </span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Export limits</h2>
        </div>
        <div className="panel__body">
          <dl className="kv">
            <div className="kv__row">
              <dt>Formats</dt>
              <dd>{limits.exportFormats.map((item) => item.toUpperCase()).join(', ')}</dd>
            </div>
            <div className="kv__row">
              <dt>Max scale</dt>
              <dd className="tabular">{limits.maxScale}×</dd>
            </div>
            <div className="kv__row">
              <dt>Max output</dt>
              <dd className="tabular">{limits.maxOutputDimension} px per side</dd>
            </div>
            <div className="kv__row">
              <dt>Plan</dt>
              <dd>{plan.name}</dd>
            </div>
          </dl>
          <p className="field__hint">
            Browser safety cap: 8192 px per side and 16 megapixels per image. Conversion runs locally
            with the HTML Canvas API.
          </p>
        </div>
      </section>
    </>
  );

  return (
    <ToolShell tool={TOOL} actions={actions} aside={aside} onFiles={toolFiles.addFiles}>
      {toolFiles.files.length === 0 ? (
        <ToolOnboarding
          tool={TOOL}
          onFiles={toolFiles.addFiles}
          onOpenWorkspace={() => setPickerOpen(true)}
          hint={`SVG only · up to ${limits.batchSize} files per batch · ${formatBytes(limits.maxFileBytes, 0)} max · converted locally`}
        />
      ) : (
        <div className="tool-split">
          <ToolFilesPanel
            files={toolFiles.files}
            activeId={toolFiles.activeId}
            onSelect={toolFiles.selectFile}
            onRemove={toolFiles.removeFile}
            onClear={toolFiles.clear}
            onAddFiles={toolFiles.addFiles}
            onOpenPicker={() => setPickerOpen(true)}
            canAddMore={toolFiles.canAddMore}
            isReading={toolFiles.isReading}
            batchLimit={toolFiles.batchLimit}
            maxFileBytes={limits.maxFileBytes}
            planName={plan.name}
          />

          <div className="tool-stack">
            {!active ? (
              <section className="panel">
                <div className="panel__body">
                  <p className="muted">Select a file from the list to preview and convert it.</p>
                </div>
              </section>
            ) : active.error ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title={`${active.name} could not be loaded`}>
                {active.error} Remove the file from the list and add a valid SVG to convert it.
              </Notice>
            ) : (
              <>
                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">
                      Output preview
                      <span className="badge badge--primary">
                        {format.toUpperCase()} · {sizeMode === 'scale' ? `${scale}×` : 'Custom size'}
                      </span>
                    </h2>
                    {targetDims ? (
                      <span className="field__hint mono tabular">
                        {targetDims.width} × {targetDims.height} px
                      </span>
                    ) : null}
                  </div>
                  <div className="panel__body panel__body--flush">
                    <SvgPreview
                      svg={active.content}
                      alt={`Output preview of ${active.name} for ${format.toUpperCase()} conversion`}
                      background={previewBackground}
                      customBackground={previewCustomColor}
                      checkerboard={appSettings.checkerboard}
                      className="converter-preview"
                    />
                    <div className="panel__foot">
                      <span className="field__hint">
                        {targetDims
                          ? `Target size: ${targetDims.width} × ${targetDims.height} px · ${
                              background === 'transparent' && format !== 'jpeg'
                                ? 'transparent background'
                                : `background ${previewCustomColor}`
                            }`
                          : 'Fix the output size to enable conversion.'}
                      </span>
                      {activeDims ? (
                        <span className="field__hint tabular">
                          Source: {Math.round(activeDims.effectiveWidth)} × {Math.round(activeDims.effectiveHeight)} px
                        </span>
                      ) : null}
                    </div>
                  </div>
                </section>

                {targetError ? (
                  <Notice tone="error" icon={<TriangleAlert size={18} />} title="Check the output size">
                    {targetError}
                  </Notice>
                ) : null}

                {limitError ? (
                  <Notice tone="warning" icon={<Info size={18} />} title="This export size is not available on your plan">
                    <div className="stack" style={{ gap: 8 }}>
                      <span>{limitError}</span>
                      {!isPro && targetDims && targetDims.width <= 4096 && targetDims.height <= 4096 ? (
                        <div>
                          <button type="button" className="btn btn--primary btn--sm" onClick={() => openUpgrade(SIZE_FEATURE)}>
                            Unlock larger exports
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </Notice>
                ) : null}

                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">Conversion result</h2>
                    <div className="row">
                      {activeResult && !activeResult.error ? (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={Download}
                          onClick={() => handleDownloadResult(activeResult)}
                        >
                          Download {format.toUpperCase()}
                        </Button>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={FileArchive}
                        onClick={() => {
                          void handleZip();
                        }}
                        disabled={completedResults.length === 0 || converting}
                      >
                        ZIP{completedResults.length > 0 ? ` (${completedResults.length})` : ''}
                      </Button>
                    </div>
                  </div>
                  <div className="panel__body">
                    {converting ? (
                      <div className="conversion-progress" role="status">
                        <div className="row row--between">
                          <span className="row" style={{ gap: 8 }}>
                            <Spinner />
                            <span>
                              Converting {progress?.done ?? 0} of {progress?.total ?? validFiles.length} files…
                            </span>
                          </span>
                          <span className="field__value">
                            {Math.round(((progress?.done ?? 0) / Math.max(1, progress?.total ?? 1)) * 100)}%
                          </span>
                        </div>
                        <div className="progress" aria-hidden="true">
                          <div
                            className="progress__bar"
                            style={{
                              width: `${((progress?.done ?? 0) / Math.max(1, progress?.total ?? 1)) * 100}%`,
                            }}
                          />
                        </div>
                        <p className="field__hint">
                          Rendering with the Canvas API. Large images can take a few seconds.
                        </p>
                      </div>
                    ) : !activeResult ? (
                      <div className="result-placeholder">
                        <span className="empty-state__icon">
                          <ImageDown size={20} aria-hidden="true" />
                        </span>
                        <p className="empty-state__title">Not converted yet</p>
                        <p className="empty-state__text">
                          Choose a format, size, and background in the options panel, then convert{' '}
                          {pluralize(validFiles.length, 'file')} to {format.toUpperCase()}.
                        </p>
                        <Button
                          variant="primary"
                          icon={ImageDown}
                          onClick={() => {
                            void handleConvert();
                          }}
                          disabled={Boolean(blockingError)}
                        >
                          Convert {pluralize(validFiles.length, 'file')}
                        </Button>
                      </div>
                    ) : activeResult.error ? (
                      <Notice tone="error" icon={<TriangleAlert size={18} />} title={`Could not convert ${active.name}`}>
                        <div className="stack" style={{ gap: 8 }}>
                          <span>{activeResult.error}</span>
                          <span className="field__hint">
                            Try a smaller size or a different format, then run the conversion again.
                          </span>
                        </div>
                      </Notice>
                    ) : (
                      <>
                        <div className="stat-grid">
                          <Stat
                            label="Dimensions"
                            value={`${activeResult.width} × ${activeResult.height}`}
                            mono
                            sub="pixels"
                          />
                          <Stat label="File size" value={formatBytes(activeResult.bytes)} mono sub={`${activeResult.bytes.toLocaleString('en-US')} bytes`} />
                          <Stat label="Format" value={format.toUpperCase()} sub={background === 'transparent' && format !== 'jpeg' ? 'Transparent background' : 'Solid background'} />
                          <Stat label="Time" value={`${activeResult.durationMs.toFixed(0)} ms`} mono sub={plan.name + ' plan'} />
                        </div>
                        <dl className="kv">
                          <div className="kv__row">
                            <dt>Output file</dt>
                            <dd className="mono">{activeResult.filename}</dd>
                          </div>
                          <div className="kv__row">
                            <dt>Quality</dt>
                            <dd>{format === 'png' ? 'Lossless' : `${quality}%`}</dd>
                          </div>
                          <div className="kv__row">
                            <dt>Exports ready</dt>
                            <dd>
                              {completedResults.length} of {validFiles.length} valid files
                            </dd>
                          </div>
                        </dl>
                        <div className="result-actions">
                          <Button
                            variant="primary"
                            icon={Download}
                            onClick={() => handleDownloadResult(activeResult)}
                          >
                            Download {activeResult.filename}
                          </Button>
                          {completedResults.length > 1 ? (
                            <Button
                              variant="secondary"
                              icon={FileArchive}
                              onClick={() => {
                                void handleZip();
                              }}
                            >
                              Download all as ZIP
                            </Button>
                          ) : null}
                          <Button
                            variant="secondary"
                            icon={ImageDown}
                            onClick={() => {
                              void handleConvert();
                            }}
                            disabled={Boolean(blockingError)}
                          >
                            Convert again
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </section>

                {completedResults.length > 1 ? (
                  <section className="panel">
                    <div className="panel__head">
                      <h2 className="panel__title">All exports in this batch</h2>
                      <span className="file-panel__count">{completedResults.length}</span>
                    </div>
                    <div className="panel__body panel__body--flush">
                      <ul className="export-list">
                        {validFiles.map((file) => {
                          const result = results[file.id];
                          if (!result) return null;
                          return (
                            <li key={file.id} className="export-row">
                              <span className="export-row__name truncate" title={file.name}>
                                {result.error ? file.name : result.filename}
                              </span>
                              {result.error ? (
                                <span className="export-row__meta text-error">Failed</span>
                              ) : (
                                <span className="export-row__meta mono tabular">
                                  {result.width} × {result.height} · {formatBytes(result.bytes)}
                                </span>
                              )}
                              {result.error ? (
                                <span className="badge badge--error">Error</span>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={Download}
                                  onClick={() => handleDownloadResult(result)}
                                  aria-label={`Download ${result.filename}`}
                                >
                                  Download
                                </Button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}

      <WorkspaceFilePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={toolFiles.addExisting}
        excludeIds={toolFiles.files.map((file) => file.id)}
        title="Add SVG files to convert"
      />
    </ToolShell>
  );
}
