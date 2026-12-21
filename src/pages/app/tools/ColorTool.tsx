import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileWarning,
  Info,
  Palette,
  Redo2,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import type { ColorEntry } from '@/types';
import { getTool } from '@/content/tools';
import { PRO_FEATURES } from '@/config/plans';
import { usePlan } from '@/contexts/PlanContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useStatus } from '@/contexts/StatusContext';
import { useToast } from '@/contexts/ToastContext';
import { useToolFiles } from '@/hooks/useToolFiles';
import { copyToClipboard } from '@/utils/clipboard';
import { ToolShell } from '@/components/layout/ToolShell';
import { ToolFilesPanel } from '@/components/files/ToolFilesPanel';
import { ToolOnboarding } from '@/components/files/ToolOnboarding';
import { WorkspaceFilePicker } from '@/components/files/WorkspaceFilePicker';
import { Button } from '@/components/common/Button';
import { CopyButton } from '@/components/common/CopyButton';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ProGate, ProPill, ProUpsell } from '@/components/common/ProGate';
import { Notice, EmptyState } from '@/components/common/primitives';
import { SvgPreview, type PreviewBackground } from '@/components/editor/SvgPreview';
import {
  colorKey,
  detectColors,
  hexToRgba,
  hslToRgb,
  paletteToCss,
  paletteToJson,
  parseColor,
  replaceColor,
  rgbToHsl,
  toCssColor,
  type Rgba,
} from '@/services/svg/colors';
import { downloadText, safeDownloadName } from '@/services/export/download';
import { formatBytes, pluralize } from '@/utils/format';
import { baseName, cn } from '@/utils/misc';

const TOOL = getTool('colors');
const COLOR_FEATURE = PRO_FEATURES.colorTools;
const HISTORY_LIMIT = 60;
const COALESCE_MS = 900;

interface FileEdit {
  svg: string;
  past: string[];
  future: string[];
}

interface ApplyOptions {
  /** Consecutive edits with the same key within a short window share one undo step. */
  actionKey: string | null;
}

/* -------------------------------------------------------------------------- */
/* Palette row                                                                */
/* -------------------------------------------------------------------------- */

function ColorRow({
  entry,
  selected,
  onSelect,
  onApply,
}: {
  entry: ColorEntry;
  selected: boolean;
  onSelect: () => void;
  onApply: (fromKey: string, target: Rgba, options: ApplyOptions) => number | null;
}) {
  const [draft, setDraft] = useState(entry.hex);
  const [error, setError] = useState(false);

  useEffect(() => {
    setDraft(entry.hex);
    setError(false);
  }, [entry.hex, entry.key]);

  const commitDraft = () => {
    const trimmed = draft.trim().toLowerCase();
    if (!trimmed || trimmed === entry.hex) {
      setDraft(entry.hex);
      setError(false);
      return;
    }
    const parsed = parseColor(trimmed);
    if (!parsed) {
      setError(true);
      return;
    }
    const keepAlpha = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed);
    const target: Rgba = keepAlpha ? { ...parsed, a: entry.a } : parsed;
    if (colorKey(target) === entry.key) {
      setDraft(entry.hex);
      setError(false);
      return;
    }
    setError(false);
    onApply(entry.key, target, { actionKey: null });
  };

  return (
    <li className={cn('color-row', selected && 'is-selected')}>
      <button
        type="button"
        className="color-row__main"
        onClick={onSelect}
        aria-pressed={selected}
        title={`Select ${entry.key}`}
      >
        <span className="color-swatch bg-checker" aria-hidden="true">
          <span style={{ background: toCssColor(entry) }} />
        </span>
        <span className="color-row__text">
          <span className="color-row__key mono">{entry.key}</span>
          <span className="color-row__meta">
            {pluralize(entry.count, 'use')}
            {entry.a < 1 ? ` · ${Math.round(entry.a * 100)}% alpha` : ''}
          </span>
        </span>
      </button>

      <div className="color-row__hex">
        <input
          className="input input--mono input--sm"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(false);
          }}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitDraft();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              setDraft(entry.hex);
              setError(false);
            }
          }}
          aria-label={`Hex value for ${entry.key}`}
          aria-invalid={error}
          spellCheck={false}
          autoComplete="off"
          maxLength={24}
        />
        {error ? <span className="field__error">Invalid color</span> : null}
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Selected color detail                                                      */
/* -------------------------------------------------------------------------- */

function SelectedColorPanel({
  entry,
  activeKey,
  isPro,
  onApply,
}: {
  entry: ColorEntry | null;
  activeKey: string | null;
  isPro: boolean;
  onApply: (fromKey: string, target: Rgba, options: ApplyOptions) => number | null;
}) {
  const toast = useToast();
  const [replaceDraft, setReplaceDraft] = useState('#7967f5');
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    setReplaceError(null);
    setReplaceDraft(entry?.hex ?? '#7967f5');
  }, [entry?.key, activeKey, entry?.hex]);

  if (!entry) {
    return (
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Selected color</h2>
        </div>
        <div className="panel__body">
          <p className="field__hint">
            Select a color from the palette to adjust its alpha, shift it with HSL sliders, or replace
            every use of it at once.
          </p>
        </div>
      </section>
    );
  }

  const hsl = rgbToHsl(entry);

  const applyReplace = () => {
    const trimmed = replaceDraft.trim();
    const parsed = parseColor(trimmed);
    if (!parsed || !/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
      setReplaceError('Enter a 6-digit hex color, e.g. #24c9a0.');
      return;
    }
    const target: Rgba = { ...parsed, a: 1 };
    if (colorKey(target) === entry.key) {
      setReplaceError('That is already the current color.');
      return;
    }
    setReplaceError(null);
    const count = onApply(entry.key, target, { actionKey: null });
    if (count) {
      toast.success(
        `Replaced ${pluralize(count, 'use')} of ${entry.key} with ${toCssColor(target)}.`,
        'Color replaced',
      );
    }
  };

  return (
    <section className="panel">
      <div className="panel__head">
        <h2 className="panel__title">Selected color</h2>
        <CopyButton
          text={entry.key}
          label="Copy color value"
          successMessage={`Copied ${entry.key}.`}
          variant="ghost"
          size="sm"
        />
      </div>
      <div className="panel__body">
        <div className="selected-color">
          <span className="selected-color__swatch bg-checker" aria-hidden="true">
            <span style={{ background: toCssColor(entry) }} />
          </span>
          <div className="selected-color__info">
            <span className="selected-color__value mono">{entry.key}</span>
            <span className="selected-color__meta">
              {pluralize(entry.count, 'use')} in this file · hex {entry.hex}
            </span>
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="color-alpha">
            <span className="field__label-text">Alpha</span>
            <span className="field__value">{Math.round(entry.a * 100)}%</span>
          </label>
          <input
            id="color-alpha"
            className="range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(entry.a * 100)}
            onChange={(event) => {
              const alpha = Number(event.target.value) / 100;
              onApply(
                entry.key,
                { r: entry.r, g: entry.g, b: entry.b, a: alpha },
                { actionKey: `alpha:${activeKey}` },
              );
            }}
          />
          <span className="field__hint">Alpha is written as an rgba() value when below 100%.</span>
        </div>

        <div className="aside-divider" />

        <div className="aside-group">
          <div className="field__label">
            <span className="field__label-text">
              HSL controls {!isPro ? <ProPill /> : null}
            </span>
          </div>
          {!isPro ? (
            <p className="field__hint">Shift hue, saturation, and lightness with sliders on Pro.</p>
          ) : null}
          <ProGate feature={COLOR_FEATURE}>
            <div className="hsl-group">
              <div className="field">
                <label className="field__label" htmlFor="color-hue">
                  <span className="field__label-text">Hue</span>
                  <span className="field__value">{hsl.h}°</span>
                </label>
                <input
                  id="color-hue"
                  className="range range--hue"
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={hsl.h}
                  onChange={(event) => {
                    if (!isPro) return;
                    const next = hslToRgb(Number(event.target.value), hsl.s, hsl.l, entry.a);
                    onApply(entry.key, next, { actionKey: `hsl:${activeKey}` });
                  }}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="color-saturation">
                  <span className="field__label-text">Saturation</span>
                  <span className="field__value">{hsl.s}%</span>
                </label>
                <input
                  id="color-saturation"
                  className="range"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={hsl.s}
                  onChange={(event) => {
                    if (!isPro) return;
                    const next = hslToRgb(hsl.h, Number(event.target.value), hsl.l, entry.a);
                    onApply(entry.key, next, { actionKey: `hsl:${activeKey}` });
                  }}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="color-lightness">
                  <span className="field__label-text">Lightness</span>
                  <span className="field__value">{hsl.l}%</span>
                </label>
                <input
                  id="color-lightness"
                  className="range"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={hsl.l}
                  onChange={(event) => {
                    if (!isPro) return;
                    const next = hslToRgb(hsl.h, hsl.s, Number(event.target.value), entry.a);
                    onApply(entry.key, next, { actionKey: `hsl:${activeKey}` });
                  }}
                />
              </div>
            </div>
          </ProGate>
        </div>

        <div className="aside-divider" />

        <div className="aside-group">
          <div className="field__label">
            <span className="field__label-text">Replace all uses of {entry.key} with</span>
          </div>
          <div className="color-field">
            <label className="color-picker color-picker--sm" title="Pick the replacement color">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(replaceDraft) ? replaceDraft : entry.hex}
                aria-label="Pick a replacement color"
                onFocus={() => {
                  sessionRef.current = `replace-pick-${Math.random().toString(36).slice(2)}`;
                }}
                onBlur={() => {
                  sessionRef.current = null;
                }}
                onChange={(event) => {
                  setReplaceDraft(event.target.value);
                  setReplaceError(null);
                  const target = hexToRgba(event.target.value, 1);
                  if (target) onApply(entry.key, target, { actionKey: sessionRef.current });
                }}
              />
              <span
                className="color-picker__swatch"
                style={{
                  background: /^#[0-9a-fA-F]{6}$/.test(replaceDraft) ? replaceDraft : entry.hex,
                }}
              />
            </label>
            <input
              className="input input--mono input--sm"
              value={replaceDraft}
              onChange={(event) => {
                setReplaceDraft(event.target.value);
                setReplaceError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyReplace();
                }
              }}
              aria-label="Replacement hex color"
              aria-invalid={Boolean(replaceError)}
              spellCheck={false}
              maxLength={24}
            />
            <Button variant="secondary" size="sm" onClick={applyReplace}>
              Replace
            </Button>
          </div>
          {replaceError ? (
            <span className="field__error">{replaceError}</span>
          ) : (
            <span className="field__hint">
              Pick a swatch for live replacement, or type a hex and press Replace. Every occurrence of the
              selected color is updated; Undo steps back.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Tool                                                                       */
/* -------------------------------------------------------------------------- */

type PreviewBg = Extract<PreviewBackground, 'checker' | 'light' | 'dark'>;

export function ColorTool() {
  const toolFiles = useToolFiles();
  const { validFiles } = toolFiles;
  const { limits, plan, isPro } = usePlan();
  const { settings: appSettings } = useSettings();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [edits, setEdits] = useState<Record<string, FileEdit>>({});
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('checker');
  const lastAction = useRef<{ fileId: string; action: string; time: number } | null>(null);

  const active = toolFiles.activeFile;
  const activeValid = Boolean(active && !active.error);

  // Create an edit entry for every newly opened valid file.
  useEffect(() => {
    setEdits((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const file of validFiles) {
        if (!next[file.id]) {
          next[file.id] = { svg: file.content, past: [], future: [] };
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  }, [validFiles]);

  useEffect(() => {
    if (!active) return;
    if (active.error) setStatus(`${active.name}: invalid SVG`, 'error');
    else setStatus(`Editing ${active.name}`, 'idle', `${plan.name} plan · color changes stay local`);
    lastAction.current = null;
    // Only announce on file switches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolFiles.activeId]);

  const edit = active && activeValid ? edits[active.id] : undefined;
  const currentSvg = activeValid && active ? (edit?.svg ?? active.content) : '';

  const colors = useMemo(() => (activeValid ? detectColors(currentSvg) : []), [activeValid, currentSvg]);

  const selectedEntry = useMemo(
    () => colors.find((color) => color.key === selectedKey) ?? colors[0] ?? null,
    [colors, selectedKey],
  );
  const effectiveSelectedKey = selectedEntry?.key ?? null;

  const canUndo = Boolean(edit && edit.past.length > 0);
  const canRedo = Boolean(edit && edit.future.length > 0);
  const modified = Boolean(activeValid && active && currentSvg !== active.content);

  const applyColorChange = useCallback(
    (fromKey: string, target: Rgba, options: ApplyOptions): number | null => {
      if (!active || !activeValid) return null;
      const result = replaceColor(currentSvg, fromKey, target);
      if (result.error) {
        toast.error(result.error);
        return null;
      }
      if (result.count === 0) {
        toast.info('No uses of that color were found, so nothing changed.');
        return null;
      }
      const now = Date.now();
      const coalesce =
        options.actionKey !== null &&
        lastAction.current !== null &&
        lastAction.current.fileId === active.id &&
        lastAction.current.action === options.actionKey &&
        now - lastAction.current.time < COALESCE_MS;
      lastAction.current = {
        fileId: active.id,
        action: options.actionKey ?? `single-${now}-${Math.random()}`,
        time: now,
      };
      const nextSvg = result.svg;
      const fileId = active.id;
      const originalContent = active.content;
      setEdits((previous) => {
        const entry = previous[fileId] ?? { svg: originalContent, past: [], future: [] };
        const past = coalesce ? entry.past : [...entry.past, entry.svg].slice(-HISTORY_LIMIT);
        return { ...previous, [fileId]: { svg: nextSvg, past, future: [] } };
      });
      setSelectedKey(colorKey(target));
      setStatus(
        `Replaced ${pluralize(result.count, 'use')} of ${fromKey} with ${toCssColor(target)}`,
        'success',
      );
      return result.count;
    },
    [active, activeValid, currentSvg, setStatus, toast],
  );

  const undo = () => {
    if (!active) return;
    lastAction.current = null;
    setEdits((previous) => {
      const entry = previous[active.id];
      const target = entry?.past[entry.past.length - 1];
      if (!entry || target === undefined) return previous;
      return {
        ...previous,
        [active.id]: {
          svg: target,
          past: entry.past.slice(0, -1),
          future: [entry.svg, ...entry.future].slice(0, HISTORY_LIMIT),
        },
      };
    });
    setStatus('Undid the last color change', 'idle');
  };

  const redo = () => {
    if (!active) return;
    lastAction.current = null;
    setEdits((previous) => {
      const entry = previous[active.id];
      const target = entry?.future[0];
      if (!entry || target === undefined) return previous;
      return {
        ...previous,
        [active.id]: {
          svg: target,
          past: [...entry.past, entry.svg].slice(-HISTORY_LIMIT),
          future: entry.future.slice(1),
        },
      };
    });
    setStatus('Redid the color change', 'idle');
  };

  const reset = () => {
    if (!active || !modified) return;
    lastAction.current = null;
    const fileId = active.id;
    const original = active.content;
    setEdits((previous) => {
      const entry = previous[fileId] ?? { svg: original, past: [], future: [] };
      return {
        ...previous,
        [fileId]: {
          svg: original,
          past: [...entry.past, entry.svg].slice(-HISTORY_LIMIT),
          future: [],
        },
      };
    });
    setStatus('Reset the file to its original colors', 'idle');
    toast.info('Color changes were reset. Use Undo to restore them.');
  };

  const handleDownload = () => {
    if (!active || active.error) return;
    const name = safeDownloadName(baseName(active.name), '.svg');
    downloadText(currentSvg, name);
    toast.success(`${name} downloaded with your updated colors.`);
    setStatus(`Downloaded ${name}`, 'success');
  };

  const paletteCss = useMemo(() => paletteToCss(colors), [colors]);
  const paletteJson = useMemo(() => paletteToJson(colors), [colors]);

  const handlePaletteCopy = async (kind: 'css' | 'json') => {
    if (!isPro) return;
    const ok = await copyToClipboard(kind === 'css' ? paletteCss : paletteJson);
    if (!ok) {
      toast.error('Your browser blocked clipboard access. Use the download buttons instead.');
      return;
    }
    toast.success(
      kind === 'css'
        ? 'Palette CSS variables copied to clipboard.'
        : 'Palette JSON copied to clipboard.',
    );
    setStatus(`Copied palette ${kind.toUpperCase()} to clipboard`, 'success');
  };

  const handlePaletteDownload = (kind: 'css' | 'json') => {
    if (!isPro) return;
    if (kind === 'css') {
      downloadText(paletteCss, 'palette.css', 'text/css');
      toast.success('palette.css downloaded.');
    } else {
      downloadText(paletteJson, 'palette.json', 'application/json');
      toast.success('palette.json downloaded.');
    }
    setStatus(`Downloaded palette.${kind} (${pluralize(colors.length, 'color')})`, 'success');
  };

  const actions = (
    <>
      <Button variant="secondary" size="sm" icon={Undo2} onClick={undo} disabled={!canUndo} title="Undo (history is kept per file)">
        Undo
      </Button>
      <Button variant="secondary" size="sm" icon={Redo2} onClick={redo} disabled={!canRedo} title="Redo">
        Redo
      </Button>
      <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset} disabled={!modified}>
        Reset
      </Button>
      <Button variant="primary" icon={Download} onClick={handleDownload} disabled={!activeValid}>
        Download SVG
      </Button>
    </>
  );

  const aside = (
    <>
      <SelectedColorPanel
        entry={selectedEntry}
        activeKey={active?.id ?? null}
        isPro={isPro}
        onApply={applyColorChange}
      />

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            Palette export {!isPro ? <ProPill /> : null}
          </h2>
        </div>
        <div className="panel__body">
          {!isPro ? (
            <ProUpsell
              feature={COLOR_FEATURE}
              text="export the detected palette as CSS variables or JSON, and unlock HSL sliders."
            />
          ) : null}
          <ProGate feature={COLOR_FEATURE} className="aside-group">
            <div className="export-grid">
              <Button
                variant="secondary"
                size="sm"
                icon={Copy}
                onClick={() => {
                  void handlePaletteCopy('css');
                }}
                disabled={colors.length === 0}
              >
                Copy CSS
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Copy}
                onClick={() => {
                  void handlePaletteCopy('json');
                }}
                disabled={colors.length === 0}
              >
                Copy JSON
              </Button>
            </div>
            <div className="export-grid">
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => handlePaletteDownload('css')}
                disabled={colors.length === 0}
              >
                palette.css
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => handlePaletteDownload('json')}
                disabled={colors.length === 0}
              >
                palette.json
              </Button>
            </div>
            <p className="field__hint">
              CSS variables and JSON include all {pluralize(colors.length, 'detected color')} with usage
              counts.
            </p>
          </ProGate>
          <div className="palette-snippet" aria-hidden="true">
            <code>--vf-1: {colors[0]?.hex ?? '#7967f5'};</code>
            <code>--vf-2: {colors[1]?.hex ?? '#24c9a0'};</code>
          </div>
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
          hint={`SVG only · up to ${limits.batchSize} files per batch · ${formatBytes(limits.maxFileBytes, 0)} max · edited locally`}
        />
      ) : (
        <div className="tool-split">
          <ToolFilesPanel
            files={toolFiles.files}
            activeId={toolFiles.activeId}
            onSelect={(id) => {
              lastAction.current = null;
              toolFiles.selectFile(id);
            }}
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
                  <p className="muted">Select a file from the list to edit its colors.</p>
                </div>
              </section>
            ) : active.error ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title={`${active.name} could not be loaded`}>
                {active.error} Remove the file from the list and add a valid SVG to edit its colors.
              </Notice>
            ) : (
              <>
                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">
                      Live preview
                      <span className={cn('badge', modified ? 'badge--warning' : 'badge--neutral')}>
                        {modified ? 'Modified' : 'Original'}
                      </span>
                    </h2>
                    <div className="row">
                      <CopyButton
                        text={currentSvg}
                        label="Copy SVG with current colors"
                        successMessage="Updated SVG copied to clipboard."
                        variant="ghost"
                        size="sm"
                      />
                      <SegmentedControl
                        options={[
                          { value: 'checker', label: 'Checker' },
                          { value: 'light', label: 'Light' },
                          { value: 'dark', label: 'Dark' },
                        ]}
                        value={previewBg}
                        onChange={(value) => setPreviewBg(value as PreviewBg)}
                        ariaLabel="Preview background"
                      />
                    </div>
                  </div>
                  <div className="panel__body panel__body--flush">
                    <SvgPreview
                      svg={currentSvg}
                      alt={`Live preview of ${active.name} with current colors`}
                      background={previewBg}
                      checkerboard={appSettings.checkerboard}
                      className="color-preview"
                    />
                    <div className="panel__foot palette-under-preview">
                      <span className="field__hint">
                        Changes update this preview instantly. Nothing is written back to the original file on
                        disk — download the result to keep it.
                      </span>
                      <span className="field__hint tabular">
                        {pluralize(colors.length, 'color')} · {pluralize(edit?.past.length ?? 0, 'undo step')}
                      </span>
                    </div>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">
                      <Palette size={15} aria-hidden="true" />
                      Detected palette
                      <span className="file-panel__count">{colors.length}</span>
                    </h2>
                    <span className="field__hint">Select a row to edit · type a hex value</span>
                  </div>
                  <div className="panel__body panel__body--flush">
                    {colors.length === 0 ? (
                      <EmptyState
                        icon={<Info size={20} aria-hidden="true" />}
                        title="No explicit colors detected"
                        text="This SVG may rely on currentColor, CSS from the page, or default black fills. Colors inside presentation attributes, inline styles, gradients, and embedded <style> blocks are detected automatically."
                      />
                    ) : (
                      <ul className="color-list" aria-label="Colors detected in this SVG">
                        {colors.map((entry) => (
                          <ColorRow
                            key={entry.key}
                            entry={entry}
                            selected={entry.key === effectiveSelectedKey}
                            onSelect={() => setSelectedKey(entry.key)}
                            onApply={applyColorChange}
                          />
                        ))}
                      </ul>
                    )}
                  </div>
                  {colors.length > 0 ? (
                    <div className="panel__foot">
                      <span className="field__hint">
                        Hex values apply when you press Enter or leave the field. Use the Selected color
                        panel to adjust alpha, HSL, or replace a color with the picker.
                      </span>
                    </div>
                  ) : null}
                </section>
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
        title="Add SVG files to the color editor"
      />
    </ToolShell>
  );
}
