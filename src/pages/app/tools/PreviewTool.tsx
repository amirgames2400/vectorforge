import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  FileWarning,
  Maximize,
  Moon,
  Pipette,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTool } from '@/content/tools';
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
import { CopyButton } from '@/components/common/CopyButton';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { Toggle } from '@/components/common/Toggle';
import { Notice } from '@/components/common/primitives';
import { SvgImage, backgroundStyle, type PreviewBackground } from '@/components/editor/SvgPreview';
import { getSvgDimensions } from '@/services/svg/parse';
import { sanitizeSvg } from '@/services/svg/sanitize';
import { downloadText, safeDownloadName } from '@/services/export/download';
import { formatBytes, clamp } from '@/utils/format';
import { cn, baseName } from '@/utils/misc';

const TOOL = getTool('preview');

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 8;
const ZOOM_FACTOR = 1.25;

interface StageSize {
  width: number;
  height: number;
}

export function PreviewTool() {
  const toolFiles = useToolFiles();
  const { limits, plan } = usePlan();
  const { settings: appSettings, updateSettings } = useSettings();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [background, setBackground] = useState<PreviewBackground>('checker');
  const [customColor, setCustomColor] = useState('#6a58f2');
  const [customDraft, setCustomDraft] = useState('#6a58f2');
  const [customError, setCustomError] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<StageSize>({ width: 720, height: 480 });
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const active = toolFiles.activeFile;
  const activeValid = Boolean(active && !active.error);
  const activeContent = activeValid ? active?.content ?? '' : '';

  const dimensions = useMemo(
    () => (active && !active.error ? getSvgDimensions(active.content) : null),
    [active],
  );
  const sanitized = useMemo(
    () => (active && !active.error ? sanitizeSvg(active.content) : null),
    [active],
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Reset the view and natural size when the active file changes.
  useEffect(() => {
    resetView();
    setNatural(null);
  }, [toolFiles.activeId, resetView]);

  useEffect(() => {
    if (!active) return;
    if (active.error) {
      setStatus(`${active.name}: invalid SVG`, 'error', 'Not rendered');
    } else {
      setStatus(`Previewing ${active.name}`, 'idle', `${plan.name} plan`);
    }
    // Only react to file switches, not to zoom/pan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolFiles.activeId]);

  // Track stage dimensions for fitting the artwork.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [activeValid, toolFiles.files.length]);

  const applyZoom = useCallback((next: number, announce = false) => {
    const clamped = clamp(next, MIN_ZOOM, MAX_ZOOM);
    setZoom(clamped);
    if (announce) setStatus(`Zoom ${Math.round(clamped * 100)}%`, 'idle');
  }, [setStatus]);

  const zoomIn = () => applyZoom(zoomRef.current * ZOOM_FACTOR, true);
  const zoomOut = () => applyZoom(zoomRef.current / ZOOM_FACTOR, true);

  const fitToStage = () => {
    resetView();
    setStatus('Artwork fitted to the stage', 'success');
  };

  // Ctrl/⌘ + wheel zooming needs a non-passive listener to prevent browser zoom.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0022);
      setZoom((previous) => clamp(previous * factor, MIN_ZOOM, MAX_ZOOM));
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [activeValid, toolFiles.files.length]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    stageRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: pan.x,
      baseY: pan.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setPan({
      x: drag.baseX + (event.clientX - drag.startX),
      y: drag.baseY + (event.clientY - drag.startY),
    });
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragging(false);
    try {
      event.currentTarget.releasePointerCapture(drag.pointerId);
    } catch {
      /* pointer capture may already be released */
    }
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = 28;
    switch (event.key) {
      case '+':
      case '=':
        event.preventDefault();
        zoomIn();
        break;
      case '-':
      case '_':
        event.preventDefault();
        zoomOut();
        break;
      case '0':
      case 'Home':
        event.preventDefault();
        fitToStage();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        setPan((p) => ({ ...p, x: p.x + step }));
        break;
      case 'ArrowRight':
        event.preventDefault();
        setPan((p) => ({ ...p, x: p.x - step }));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setPan((p) => ({ ...p, y: p.y + step }));
        break;
      case 'ArrowDown':
        event.preventDefault();
        setPan((p) => ({ ...p, y: p.y - step }));
        break;
      default:
        break;
    }
  };

  const handleDownload = () => {
    if (!active || active.error) return;
    const name = safeDownloadName(baseName(active.name), '.svg');
    downloadText(active.content, name);
    toast.success(`${name} downloaded.`);
    setStatus(`Downloaded ${name}`, 'success');
  };

  const scale = zoom;
  const natW = natural?.width || dimensions?.effectiveWidth || 300;
  const natH = natural?.height || dimensions?.effectiveHeight || 150;
  const fitScale = Math.min((stageSize.width * 0.82) / natW, (stageSize.height * 0.82) / natH);
  const displayWidth = Math.max(1, natW * fitScale);
  const displayHeight = Math.max(1, natH * fitScale);

  const stageStyle = backgroundStyle(background, customColor, appSettings.checkerboard);
  const stageIsChecker = background === 'checker' && appSettings.checkerboard;

  const commitCustomColor = (value: string) => {
    setCustomDraft(value);
    if (/^#[0-9a-fA-F]{6}$/.test(value.trim())) {
      setCustomColor(value.trim());
      setCustomError(null);
    } else {
      setCustomError('Enter a 6-digit hex color, e.g. #6a58f2.');
    }
  };

  const actions = (
    <>
      <CopyButton
        text={activeContent}
        label="Copy SVG source"
        successMessage="SVG source copied to clipboard."
        variant="secondary"
        showLabel
        disabled={!activeValid}
      />
      <Button variant="primary" icon={Download} onClick={handleDownload} disabled={!activeValid}>
        Download SVG
      </Button>
    </>
  );

  const aside = (
    <>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Background</h2>
        </div>
        <div className="panel__body">
          <SegmentedControl
            options={[
              { value: 'checker', label: 'Checker' },
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
              { value: 'custom', label: 'Custom', icon: Pipette },
            ]}
            value={background}
            onChange={(value) => setBackground(value as PreviewBackground)}
            ariaLabel="Preview background"
            block
          />
          {background === 'custom' ? (
            <div className="field">
              <label className="field__label" htmlFor="preview-custom-color">
                <span className="field__label-text">Custom background color</span>
              </label>
              <div className="color-field">
                <label className="color-picker color-picker--sm" title="Pick a background color">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(event) => commitCustomColor(event.target.value)}
                    aria-label="Pick a custom background color"
                  />
                  <span className="color-picker__swatch" style={{ background: customColor }} />
                </label>
                <input
                  id="preview-custom-color"
                  className="input input--mono input--sm"
                  value={customDraft}
                  onChange={(event) => commitCustomColor(event.target.value)}
                  onBlur={() => {
                    if (customError) {
                      setCustomDraft(customColor);
                      setCustomError(null);
                    }
                  }}
                  aria-invalid={Boolean(customError)}
                  spellCheck={false}
                  maxLength={7}
                />
              </div>
              {customError ? <span className="field__error">{customError}</span> : (
                <span className="field__hint">Test artwork contrast against any solid color.</span>
              )}
            </div>
          ) : null}
          <Toggle
            checked={appSettings.checkerboard}
            onChange={(checked) => updateSettings({ checkerboard: checked })}
            label="Checkerboard pattern"
            description="Show transparency as a checkerboard. Also used in other tool previews."
          />
          <p className="field__hint">
            This preference is saved on this device and shared by the Optimizer, Color Editor, and
            Converter previews.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Artwork info</h2>
        </div>
        <div className="panel__body">
          {activeValid && dimensions ? (
            <dl className="kv">
              <div className="kv__row">
                <dt>File</dt>
                <dd className="truncate" title={active?.name}>
                  {active?.name}
                </dd>
              </div>
              <div className="kv__row">
                <dt>Size</dt>
                <dd className="tabular">{active ? formatBytes(active.size) : '—'}</dd>
              </div>
              <div className="kv__row">
                <dt>Dimensions</dt>
                <dd className="mono">
                  {Math.round(dimensions.effectiveWidth)} × {Math.round(dimensions.effectiveHeight)} px
                </dd>
              </div>
              <div className="kv__row">
                <dt>viewBox</dt>
                <dd className="mono">{dimensions.viewBox ?? 'Not set'}</dd>
              </div>
              <div className="kv__row">
                <dt>Intrinsic size</dt>
                <dd>{dimensions.hasIntrinsicSize ? 'Yes' : 'No — viewBox only'}</dd>
              </div>
              <div className="kv__row">
                <dt>Rendered pixels</dt>
                <dd className="mono tabular">
                  {natural ? `${natural.width} × ${natural.height}` : 'Measuring…'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="field__hint">Open a valid SVG file to see its dimensions and metadata.</p>
          )}

          {sanitized && sanitized.removed.length > 0 ? (
            <Notice tone="warning" icon={<AlertTriangle size={16} />} title={`${sanitized.removed.length} unsafe item${sanitized.removed.length === 1 ? '' : 's'} removed`}>
              <ul className="clean-list">
                {sanitized.removed.slice(0, 6).map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
                {sanitized.removed.length > 6 ? <li>…and {sanitized.removed.length - 6} more</li> : null}
              </ul>
            </Notice>
          ) : null}

          <p className="field__hint">
            Every file is sanitized and rendered as an isolated image — scripts never run in VectorForge.
          </p>
        </div>
      </section>

      {activeValid && active ? (
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Continue with this file</h2>
          </div>
          <div className="panel__body">
            <div className="quick-links">
              {(['optimizer', 'colors', 'inspector', 'converter'] as const).map((toolId) => {
                const target = getTool(toolId);
                const Icon = target.icon;
                return (
                  <Link
                    key={toolId}
                    to={target.appPath}
                    state={{ fileIds: [active.id] }}
                    className="quick-link"
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{target.name}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );

  return (
    <ToolShell tool={TOOL} actions={actions} aside={aside} onFiles={toolFiles.addFiles}>
      {toolFiles.files.length === 0 ? (
        <ToolOnboarding
          tool={TOOL}
          onFiles={toolFiles.addFiles}
          onOpenWorkspace={() => setPickerOpen(true)}
          hint={`SVG only · up to ${limits.batchSize} files per batch · ${formatBytes(limits.maxFileBytes, 0)} max · rendered locally`}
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
                  <p className="muted">Select a file from the list to preview it.</p>
                </div>
              </section>
            ) : active.error ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title={`${active.name} could not be loaded`}>
                {active.error} Remove the file from the list and add a valid SVG to preview it.
              </Notice>
            ) : (
              <section className="panel preview-panel">
                <div className="preview-toolbar">
                  <div className="preview-toolbar__group">
                    <button
                      type="button"
                      className="btn btn--secondary btn--icon btn--sm"
                      onClick={zoomOut}
                      disabled={scale <= MIN_ZOOM}
                      aria-label="Zoom out"
                      title="Zoom out (−)"
                    >
                      <ZoomOut size={16} aria-hidden="true" />
                    </button>
                    <span className="preview-zoom-readout" aria-live="polite">
                      {Math.round(scale * 100)}%
                    </span>
                    <button
                      type="button"
                      className="btn btn--secondary btn--icon btn--sm"
                      onClick={zoomIn}
                      disabled={scale >= MAX_ZOOM}
                      aria-label="Zoom in"
                      title="Zoom in (+)"
                    >
                      <ZoomIn size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={fitToStage}
                      title="Fit artwork to the stage (0)"
                    >
                      <Maximize size={15} aria-hidden="true" />
                      Fit
                    </button>
                  </div>
                  <div className="preview-toolbar__group">
                    <span className="preview-toolbar__hint">Drag to pan · Ctrl/⌘ + scroll to zoom</span>
                  </div>
                </div>

                <div
                  ref={stageRef}
                  className={cn('preview-stage', stageIsChecker && 'bg-checker', dragging && 'is-dragging')}
                  style={stageStyle}
                  tabIndex={0}
                  role="group"
                  aria-label={`Preview of ${active.name}. Drag to pan. Press plus or minus to zoom, 0 to fit, arrow keys to pan.`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={handleStageKeyDown}
                >
                  <div
                    className="preview-transform"
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}
                  >
                    <SvgImage
                      svg={activeContent}
                      alt={`Rendered preview of ${active.name}`}
                      imgStyle={{
                        width: `${displayWidth}px`,
                        height: `${displayHeight}px`,
                        maxWidth: 'none',
                        maxHeight: 'none',
                      }}
                      onLoaded={(dims) => setNatural(dims)}
                    />
                  </div>
                </div>

                <div className="preview-footer">
                  <div className="preview-footer__file">
                    <span className="preview-footer__name truncate" title={active.name}>
                      {active.name}
                    </span>
                    <span className="preview-footer__meta">
                      {active ? formatBytes(active.size) : ''}
                      {dimensions
                        ? ` · ${Math.round(dimensions.effectiveWidth)} × ${Math.round(dimensions.effectiveHeight)} px`
                        : ''}
                      {dimensions?.viewBox ? ` · viewBox ${dimensions.viewBox}` : ' · no viewBox'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={resetView}
                    disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                  >
                    Reset view
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      <WorkspaceFilePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={toolFiles.addExisting}
        excludeIds={toolFiles.files.map((file) => file.id)}
        title="Add SVG files to preview"
      />
    </ToolShell>
  );
}
