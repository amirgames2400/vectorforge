import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FileArchive,
  FileWarning,
  Info,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OptimizeResult, OptimizerPreset, OptimizerSettings, SvgFile } from '@/types';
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
import { Tabs } from '@/components/common/Tabs';
import { Tooltip } from '@/components/common/Tooltip';
import { CopyButton } from '@/components/common/CopyButton';
import { CodeBlock } from '@/components/common/CodeBlock';
import { SvgPreview, type PreviewBackground } from '@/components/editor/SvgPreview';
import { Notice, Spinner, Stat } from '@/components/common/primitives';
import { ProGate, ProPill, ProUpsell } from '@/components/common/ProGate';
import {
  OPTIMIZER_PRESETS,
  optimizeSvg,
  presetDefaults,
} from '@/services/svg/optimize';
import { downloadText, downloadZip, safeDownloadName } from '@/services/export/download';
import { formatBytes, formatNumber, pluralize, reductionPercent } from '@/utils/format';
import { baseName, cn } from '@/utils/misc';

const TOOL = getTool('optimizer');

type ResultTab = 'preview' | 'optimized' | 'original';

interface RunState {
  key: string;
  results: Record<string, OptimizeResult>;
}

type BooleanSettingKey = {
  [K in keyof OptimizerSettings]-?: OptimizerSettings[K] extends boolean ? K : never;
}[keyof OptimizerSettings];

const PLUGIN_TOGGLES: { key: BooleanSettingKey; label: string; hint: string }[] = [
  { key: 'removeComments', label: 'Remove comments', hint: 'Strips XML comments.' },
  { key: 'removeMetadata', label: 'Remove metadata', hint: 'Removes editor metadata such as <metadata>.' },
  { key: 'removeTitle', label: 'Remove <title>', hint: 'Also removes the accessible name. Use with care.' },
  { key: 'removeDesc', label: 'Remove <desc>', hint: 'Removes description elements.' },
  { key: 'cleanupIds', label: 'Clean up IDs', hint: 'Shortens and removes unused IDs.' },
  { key: 'collapseGroups', label: 'Collapse groups', hint: 'Flattens groups that do nothing.' },
  { key: 'mergePaths', label: 'Merge paths', hint: 'Combines compatible paths into one.' },
  { key: 'convertShapeToPath', label: 'Shapes to paths', hint: 'Converts rect, circle, line and others to path data.' },
  { key: 'removeHiddenElems', label: 'Remove hidden elements', hint: 'Drops elements that never render.' },
  { key: 'removeUselessStrokeAndFill', label: 'Remove useless paint', hint: 'Drops strokes and fills that have no effect.' },
  { key: 'sortAttrs', label: 'Sort attributes', hint: 'Alphabetically orders attributes for better gzip.' },
  { key: 'minifyStyles', label: 'Minify styles', hint: 'Compresses embedded CSS.' },
  { key: 'removeDimensions', label: 'Remove width / height', hint: 'Leaves only the viewBox so CSS controls size.' },
  { key: 'removeXMLNS', label: 'Remove XML namespace', hint: 'Only for inline SVG in HTML, not standalone files.' },
];

const ADVANCED_FEATURE = PRO_FEATURES.optimizerControls;

export function OptimizerTool() {
  const toolFiles = useToolFiles();
  const { validFiles } = toolFiles;
  const { limits, plan, isPro, openUpgrade } = usePlan();
  const { settings: appSettings, updateSettings } = useSettings();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [options, setOptions] = useState<OptimizerSettings>(() => presetDefaults('balanced'));
  const [run, setRun] = useState<RunState | null>(null);
  const [processing, setProcessing] = useState(false);
  const [tab, setTab] = useState<ResultTab>('preview');
  const [previewBg, setPreviewBg] = useState<PreviewBackground>('checker');

  const optionsKey = useMemo(() => JSON.stringify(options), [options]);
  const auto = appSettings.autoOptimize;

  // A lapsed Pro plan falls back to the selected preset's defaults so custom
  // Pro-only settings never leak into Free optimizations.
  useEffect(() => {
    if (isPro) return;
    setOptions((previous) => {
      const defaults = presetDefaults(previous.preset);
      return JSON.stringify(previous) === JSON.stringify(defaults) ? previous : defaults;
    });
  }, [isPro]);

  const compute = useCallback(
    (filesToRun: SvgFile[], currentOptions: OptimizerSettings) => {
      const results: Record<string, OptimizeResult> = {};
      let ok = 0;
      let failed = 0;
      let saved = 0;
      for (const file of filesToRun) {
        const result: OptimizeResult = { ...optimizeSvg(file.content, currentOptions), fileId: file.id };
        results[file.id] = result;
        if (result.error) {
          failed += 1;
        } else {
          ok += 1;
          saved += result.originalSize - result.optimizedSize;
        }
      }
      return { results, ok, failed, saved };
    },
    [],
  );

  // Auto-optimize whenever files or options change.
  useEffect(() => {
    if (!auto) return;
    if (validFiles.length === 0) {
      setRun(null);
      setProcessing(false);
      return;
    }
    setProcessing(true);
    setStatus(`Optimizing ${pluralize(validFiles.length, 'file')}…`, 'busy');
    const handle = window.setTimeout(() => {
      const started = performance.now();
      const { results, ok, failed, saved } = compute(validFiles, options);
      setRun({ key: optionsKey, results });
      setProcessing(false);
      const elapsed = Math.round(performance.now() - started);
      if (failed > 0) {
        setStatus(
          `Optimized ${ok} of ${validFiles.length} files — ${failed} failed`,
          'error',
          `Saved ${formatBytes(Math.max(0, saved))}`,
        );
      } else {
        setStatus(
          `Optimized ${pluralize(validFiles.length, 'file')} — saved ${formatBytes(Math.max(0, saved))}`,
          'success',
          `${elapsed} ms · ${plan.name} plan`,
        );
      }
    }, 140);
    return () => window.clearTimeout(handle);
  }, [auto, validFiles, options, optionsKey, compute, setStatus, plan.name]);

  const manualOptimize = async () => {
    if (validFiles.length === 0 || processing) return;
    setProcessing(true);
    setStatus(`Optimizing ${pluralize(validFiles.length, 'file')}…`, 'busy');
    await new Promise((resolve) => window.setTimeout(resolve, 40));
    const { results, ok, failed, saved } = compute(validFiles, options);
    setRun({ key: optionsKey, results });
    setProcessing(false);
    if (failed > 0) {
      setStatus(`Optimized ${ok} of ${validFiles.length} files — ${failed} failed`, 'error');
      toast.warning(`${pluralize(failed, 'file')} could not be optimized. Check the result panel for details.`);
    } else {
      setStatus(`Optimized ${pluralize(validFiles.length, 'file')} — saved ${formatBytes(Math.max(0, saved))}`, 'success');
      toast.success(`Saved ${formatBytes(Math.max(0, saved))} (${ok} of ${validFiles.length} files).`, 'Optimization complete');
    }
  };

  const active = toolFiles.activeFile;
  const upToDate = run !== null && run.key === optionsKey;
  const activeResult = active && upToDate ? run?.results[active.id] : undefined;
  const readyResults = useMemo(() => {
    if (!run || run.key !== optionsKey) return [];
    return validFiles
      .map((file) => ({ file, result: run.results[file.id] }))
      .filter((item): item is { file: SvgFile; result: OptimizeResult } => Boolean(item.result && !item.result.error));
  }, [run, optionsKey, validFiles]);

  const updateOption = <K extends keyof OptimizerSettings,>(key: K, value: OptimizerSettings[K]) => {
    if (!isPro) {
      openUpgrade(ADVANCED_FEATURE);
      return;
    }
    setOptions((previous) => ({ ...previous, [key]: value }));
  };

  const choosePreset = (preset: OptimizerPreset) => {
    setOptions(presetDefaults(preset));
    setTab('preview');
  };

  const handleDownload = (file: SvgFile, result: OptimizeResult) => {
    downloadText(result.data, safeDownloadName(`${baseName(file.name)}-optimized`, '.svg'));
    toast.success(`${baseName(file.name)}-optimized.svg downloaded.`);
    setStatus(`Downloaded ${baseName(file.name)}-optimized.svg`, 'success');
  };

  const handleZip = async () => {
    if (readyResults.length === 0) return;
    try {
      await downloadZip(
        readyResults.map(({ file, result }) => ({
          name: safeDownloadName(`${baseName(file.name)}-optimized`, '.svg'),
          data: result.data,
        })),
        'vectorforge-optimized',
      );
      toast.success(`${pluralize(readyResults.length, 'optimized file')} bundled into vectorforge-optimized.zip.`);
      setStatus('ZIP archive downloaded', 'success');
    } catch {
      toast.error('The ZIP archive could not be created. Try downloading files individually.');
    }
  };

  const saved = activeResult && !activeResult.error ? activeResult.originalSize - activeResult.optimizedSize : 0;
  const savedPct = activeResult && !activeResult.error ? reductionPercent(activeResult.originalSize, activeResult.optimizedSize) : 0;

  const actions = (
    <>
      <Button
        variant={auto ? 'secondary' : 'primary'}
        icon={auto ? RefreshCw : Play}
        onClick={manualOptimize}
        disabled={validFiles.length === 0 || processing}
        loading={processing && !auto}
      >
        {auto ? 'Re-run' : 'Optimize now'}
      </Button>
      <Button
        variant="secondary"
        icon={FileArchive}
        onClick={handleZip}
        disabled={readyResults.length === 0}
        title={readyResults.length === 0 ? 'Optimize at least one file first' : 'Download every optimized file as a ZIP'}
      >
        Download ZIP{readyResults.length > 0 ? ` (${readyResults.length})` : ''}
      </Button>
    </>
  );

  const aside = (
    <>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Preset</h2>
        </div>
        <div className="panel__body">
          <div className="preset-list" role="group" aria-label="Optimization preset">
            {OPTIMIZER_PRESETS.map((preset) => {
              const selected = options.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={cn('preset-option', selected && 'is-selected')}
                  aria-pressed={selected}
                  onClick={() => choosePreset(preset.id)}
                >
                  <span className="preset-option__head">
                    <span className="preset-option__name">{preset.label}</span>
                    {selected ? <Check size={15} aria-hidden="true" /> : null}
                  </span>
                  <span className="preset-option__text">{preset.description}</span>
                </button>
              );
            })}
          </div>

          <Toggle
            checked={auto}
            onChange={(checked) => updateSettings({ autoOptimize: checked })}
            label="Optimize automatically"
            description="Run SVGO again whenever files or options change."
          />

          {options.preset === 'balanced' ? (
            <p className="field__hint">
              Balanced is SVGO’s default preset tuned for 3-decimal precision. Switching presets resets
              advanced options to that preset’s defaults.
            </p>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            Advanced controls {!isPro ? <ProPill /> : null}
          </h2>
          {isPro ? (
            <Tooltip label="Reset advanced options to the selected preset defaults" side="left">
              <button
                type="button"
                className="btn btn--ghost btn--icon btn--sm"
                onClick={() => choosePreset(options.preset)}
                aria-label="Reset options to preset defaults"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : null}
        </div>
        <div className="panel__body">
          {!isPro ? (
            <ProUpsell
              feature={ADVANCED_FEATURE}
              text="unlock precision, multipass, pretty output, and every plugin toggle below."
            />
          ) : null}
          <ProGate feature={ADVANCED_FEATURE} className="aside-group">
            <div className="field">
              <label className="field__label" htmlFor="opt-precision">
                <span className="field__label-text">Float precision</span>
                <span className="field__value">{options.precision} decimal{options.precision === 1 ? '' : 's'}</span>
              </label>
              <input
                id="opt-precision"
                className="range"
                type="range"
                min={0}
                max={6}
                step={1}
                value={options.precision}
                onChange={(event) => updateOption('precision', Number(event.target.value))}
              />
              <span className="field__hint">Lower precision rounds coordinates more aggressively and saves bytes.</span>
            </div>

            <Toggle
              checked={options.multipass}
              onChange={(checked) => updateOption('multipass', checked)}
              label="Multipass"
              description="Repeat optimization until the output stops shrinking."
            />
            <Toggle
              checked={options.pretty}
              onChange={(checked) => updateOption('pretty', checked)}
              label="Pretty-print"
              description="Indent the output with two spaces for readability."
            />

            <div className="aside-divider" />

            <div className="toggle-list">
              {PLUGIN_TOGGLES.map((plugin) => (
                <Toggle
                  key={plugin.key}
                  checked={Boolean(options[plugin.key])}
                  onChange={(checked) => updateOption(plugin.key, checked)}
                  label={plugin.label}
                  description={plugin.hint}
                />
              ))}
            </div>
          </ProGate>
          {!isPro ? (
            <p className="field__hint">
              Free includes all three presets. Pro exposes each SVGO plugin so you can fine-tune exactly
              what gets removed.
            </p>
          ) : null}
        </div>
      </section>
    </>
  );

  return (
    <ToolShell
      tool={TOOL}
      actions={actions}
      aside={aside}
      onFiles={toolFiles.addFiles}
    >
      {toolFiles.files.length === 0 ? (
        <ToolOnboarding
          tool={TOOL}
          onFiles={toolFiles.addFiles}
          onOpenWorkspace={() => setPickerOpen(true)}
          hint={`SVG only · up to ${limits.batchSize} files per batch · ${formatBytes(limits.maxFileBytes, 0)} max · processed locally`}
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
                  <p className="muted">Select a file from the list to see its optimization result.</p>
                </div>
              </section>
            ) : active.error ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title={`${active.name} could not be loaded`}>
                {active.error} Remove the file from the list and add a valid SVG to continue.
              </Notice>
            ) : !activeResult ? (
              <section className="panel">
                <div className="panel__body">
                  {processing ? (
                    <div className="result-placeholder" role="status">
                      <Spinner large />
                      <p>Optimizing {pluralize(validFiles.length, 'file')}…</p>
                    </div>
                  ) : (
                    <div className="result-placeholder">
                      <span className="empty-state__icon">
                        <Play size={20} aria-hidden="true" />
                      </span>
                      <p className="empty-state__title">
                        {upToDate && activeResult === undefined && run ? 'No result for this file yet' : 'Ready to optimize'}
                      </p>
                      <p className="empty-state__text">
                        {auto
                          ? 'Automatic optimization is on. Update the files if this message stays visible.'
                          : 'Automatic optimization is off. Run the optimizer to generate an output with the current options.'}
                      </p>
                      <Button variant="primary" icon={Play} onClick={manualOptimize} disabled={processing}>
                        Optimize {pluralize(validFiles.length, 'file')}
                      </Button>
                    </div>
                  )}
                </div>
              </section>
            ) : activeResult.error ? (
              <Notice tone="error" icon={<TriangleAlert size={18} />} title="Optimization failed">
                {activeResult.error} The original file is still available in the Original tab below.
              </Notice>
            ) : (
              <>
                <div className="stat-grid">
                  <Stat label="Original" value={formatBytes(activeResult.originalSize)} mono sub={`${formatNumber(activeResult.originalSize)} bytes`} />
                  <Stat label="Optimized" value={formatBytes(activeResult.optimizedSize)} mono tone="success" sub={`${formatNumber(activeResult.optimizedSize)} bytes`} />
                  <Stat
                    label="Savings"
                    value={formatBytes(Math.abs(saved))}
                    mono
                    tone={saved > 0 ? 'success' : saved < 0 ? 'warning' : undefined}
                    sub={saved === 0 ? 'No change' : saved > 0 ? `${savedPct.toFixed(1)}% smaller` : `${Math.abs(savedPct).toFixed(1)}% larger`}
                  />
                  <Stat label="Time" value={`${activeResult.durationMs.toFixed(0)} ms`} mono sub={`${options.preset} preset`} />
                </div>

                {saved < 0 ? (
                  <Notice tone="warning" icon={<Info size={18} />} title="Output is larger than the original">
                    This file was already tightly minified. Try the Safe preset, or download the original
                    from the Original tab.
                  </Notice>
                ) : null}

                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">
                      Result <span className="panel-file-name">{active.name}</span>
                    </h2>
                    <div className="row">
                      <CopyButton
                        text={activeResult.data}
                        label="Copy optimized SVG"
                        successMessage="Optimized SVG copied to clipboard."
                        variant="ghost"
                        size="sm"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Download}
                        onClick={() => handleDownload(active, activeResult)}
                      >
                        Download SVG
                      </Button>
                    </div>
                  </div>
                  <div className="panel__body panel__body--flush result-tabs-body">
                    <Tabs
                      tabs={[
                        { id: 'preview', label: 'Preview' },
                        { id: 'optimized', label: 'Optimized source' },
                        { id: 'original', label: 'Original source' },
                      ]}
                      value={tab}
                      onChange={(id) => setTab(id as ResultTab)}
                      ariaLabel="Optimization result views"
                      idPrefix="opt-result"
                      className="result-tabs"
                    />
                    <div
                      role="tabpanel"
                      id="opt-result-panel-preview"
                      aria-labelledby="opt-result-tab-preview"
                      hidden={tab !== 'preview'}
                      className="result-tab-panel"
                    >
                      <div className="result-tab-toolbar">
                        <span className="panel__description" style={{ marginTop: 0 }}>
                          Sanitized rendering of the optimized SVG. Transparency is shown on a checkerboard.
                        </span>
                        <SegmentedControl
                          options={[
                            { value: 'checker', label: 'Checker' },
                            { value: 'light', label: 'Light' },
                            { value: 'dark', label: 'Dark' },
                          ]}
                          value={previewBg}
                          onChange={(value) => setPreviewBg(value as PreviewBackground)}
                          ariaLabel="Preview background"
                        />
                      </div>
                      <SvgPreview
                        svg={activeResult.data}
                        alt={`Optimized preview of ${active.name}`}
                        background={previewBg}
                        checkerboard={appSettings.checkerboard}
                        className="result-preview"
                      />
                    </div>
                    <div
                      role="tabpanel"
                      id="opt-result-panel-optimized"
                      aria-labelledby="opt-result-tab-optimized"
                      hidden={tab !== 'optimized'}
                      className="result-tab-panel"
                    >
                      <CodeBlock
                        code={activeResult.data}
                        language="xml"
                        title="Optimized SVG"
                        copyLabel="Copy optimized SVG"
                        copySuccessMessage="Optimized SVG copied to clipboard."
                        maxHeight={380}
                        showCopy={false}
                        className="code-block--flush"
                        ariaLabel="Optimized SVG source"
                      />
                    </div>
                    <div
                      role="tabpanel"
                      id="opt-result-panel-original"
                      aria-labelledby="opt-result-tab-original"
                      hidden={tab !== 'original'}
                      className="result-tab-panel"
                    >
                      <CodeBlock
                        code={active.content}
                        language="xml"
                        title="Original SVG"
                        copyLabel="Copy original SVG"
                        copySuccessMessage="Original SVG copied to clipboard."
                        maxHeight={380}
                        showCopy={false}
                        className="code-block--flush"
                        ariaLabel="Original SVG source"
                      />
                    </div>
                  </div>
                </section>

                <div className="tool-next">
                  <span className="tool-next__label">Continue with this file</span>
                  <Link to="/app/preview" state={{ fileIds: [active.id] }} className="btn btn--secondary btn--sm">
                    Preview <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/app/inspector" state={{ fileIds: [active.id] }} className="btn btn--secondary btn--sm">
                    Inspect <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  {!isPro ? (
                    <button type="button" className="btn btn--ghost btn--sm text-primary" onClick={() => openUpgrade(ADVANCED_FEATURE)}>
                      <ShieldAlert size={14} aria-hidden="true" />
                      Unlock advanced controls
                    </button>
                  ) : null}
                </div>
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
        title="Add SVG files to the optimizer"
      />
    </ToolShell>
  );
}
