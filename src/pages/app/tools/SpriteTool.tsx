import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileWarning,
  GripVertical,
  Info,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import type { SvgFile } from '@/types';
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
import { Tabs } from '@/components/common/Tabs';
import { Toggle } from '@/components/common/Toggle';
import { Tooltip } from '@/components/common/Tooltip';
import { CodeBlock } from '@/components/common/CodeBlock';
import { SvgPreview, SvgImage } from '@/components/editor/SvgPreview';
import { Notice, Spinner } from '@/components/common/primitives';
import { ProGate, ProPill, ProUpsell } from '@/components/common/ProGate';
import {
  DEFAULT_SPRITE_OPTIONS,
  buildSprite,
  buildSpritePreview,
  buildSpriteUsage,
  findInternalIdCollisions,
  type SpriteIconInput,
  type SpriteOptions,
} from '@/services/svg/sprite';
import { downloadText, safeDownloadName } from '@/services/export/download';
import { formatBytes, pluralize } from '@/utils/format';
import { baseName, cn, slugifyId } from '@/utils/misc';

const TOOL = getTool('sprite');
const ID_PATTERN = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const SPRITE_FEATURE = PRO_FEATURES.spriteTools;

interface SpriteRow {
  fileId: string;
  id: string;
  title: string;
}

type OutputTab = 'preview' | 'usage' | 'source';
type UsageLanguage = 'html' | 'react' | 'css';

function defaultRow(file: SvgFile): SpriteRow {
  const base = baseName(file.name);
  return { fileId: file.id, id: slugifyId(base), title: base };
}

export function SpriteTool() {
  const toolFiles = useToolFiles();
  const { validFiles, activeId } = toolFiles;
  const { limits, plan, isPro, openUpgrade } = usePlan();
  const { settings: appSettings } = useSettings();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [rows, setRows] = useState<SpriteRow[]>([]);
  const [options, setOptions] = useState<SpriteOptions>(DEFAULT_SPRITE_OPTIONS);
  const [tab, setTab] = useState<OutputTab>('preview');
  const [usageLanguage, setUsageLanguage] = useState<UsageLanguage>('html');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Keep row metadata in sync with the files open in this tool.
  useEffect(() => {
    setRows((previous) => {
      const validIds = new Set(validFiles.map((file) => file.id));
      const kept = previous.filter((row) => validIds.has(row.fileId));
      const known = new Set(kept.map((row) => row.fileId));
      const added = validFiles.filter((file) => !known.has(file.id)).map(defaultRow);
      if (added.length === 0 && kept.length === previous.length) return previous;
      return [...kept, ...added];
    });
  }, [validFiles]);

  useEffect(() => {
    if (validFiles.length === 0) return;
    setStatus(
      `Sprite builder: ${pluralize(validFiles.length, 'icon')} loaded`,
      'idle',
      `${plan.name} plan · up to ${limits.batchSize} files`,
    );
    // Only announce when the number of icons changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validFiles.length]);

  const effectivePrefix = isPro ? options.prefix.trim() : '';
  const effectiveOptions = useMemo<SpriteOptions>(
    () => (isPro ? options : DEFAULT_SPRITE_OPTIONS),
    [isPro, options],
  );

  const prefixError = useMemo(() => {
    if (!isPro || !effectivePrefix) return null;
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(effectivePrefix)) {
      return 'Use letters, numbers, “-”, “_”, or “.” and start with a letter or underscore.';
    }
    return null;
  }, [isPro, effectivePrefix]);

  const iconInputs = useMemo<SpriteIconInput[]>(() => {
    // Follow the editable row order, not the upload order, so moving rows
    // reorders the generated <symbol>s. Files without a row yet (the render
    // right after adding a file) are appended in upload order.
    const byId = new Map(validFiles.map((file) => [file.id, file]));
    const ordered: SvgFile[] = [];
    for (const row of rows) {
      const file = byId.get(row.fileId);
      if (file) {
        ordered.push(file);
        byId.delete(row.fileId);
      }
    }
    ordered.push(...validFiles.filter((file) => byId.has(file.id)));
    return ordered.map((file) => {
      const row = rows.find((item) => item.fileId === file.id) ?? defaultRow(file);
      return {
        fileId: file.id,
        name: file.name,
        id: row.id.trim() || slugifyId(baseName(file.name)),
        title: row.title.trim() || baseName(file.name),
        svg: file.content,
      };
    });
  }, [validFiles, rows]);

  const rowErrors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const icon of iconInputs) {
      const finalId = `${effectivePrefix}${icon.id}`.trim();
      counts.set(finalId, (counts.get(finalId) ?? 0) + 1);
    }
    const errors = new Map<string, string>();
    for (const icon of iconInputs) {
      const finalId = `${effectivePrefix}${icon.id}`.trim();
      if (!ID_PATTERN.test(finalId)) {
        errors.set(
          icon.fileId,
          'Invalid ID. Start with a letter or underscore and use only letters, numbers, “-”, “_”, or “.”.',
        );
      } else if ((counts.get(finalId) ?? 0) > 1) {
        errors.set(icon.fileId, `“${finalId}” is used by more than one symbol. IDs must be unique.`);
      }
    }
    return errors;
  }, [iconInputs, effectivePrefix]);

  const hasBlockingErrors = Boolean(prefixError) || rowErrors.size > 0;

  const buildResult = useMemo(
    () => (iconInputs.length === 0 ? null : buildSprite(iconInputs, effectiveOptions)),
    [iconInputs, effectiveOptions],
  );

  const previewSvg = useMemo(
    () => (buildResult && !buildResult.error ? buildSpritePreview(buildResult.symbols, buildResult.sprite) : ''),
    [buildResult],
  );
  const usage = useMemo(
    () => (buildResult ? buildSpriteUsage(buildResult.symbols, 'sprite.svg') : null),
    [buildResult],
  );
  const internalCollisions = useMemo(
    () =>
      effectiveOptions.prefixInternalIds ? [] : findInternalIdCollisions(iconInputs),
    [iconInputs, effectiveOptions.prefixInternalIds],
  );

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (buildResult) list.push(...buildResult.warnings);
    if (internalCollisions.length > 0) {
      list.push(
        `Internal IDs shared by several icons: ${internalCollisions.join(', ')}. Gradient and clip-path references may point at the wrong icon — rename them${isPro ? ' or enable “Prefix internal IDs”' : ' (Pro can prefix them automatically)'}.`,
      );
    }
    return Array.from(new Set(list));
  }, [buildResult, internalCollisions, isPro]);

  const symbols = buildResult?.symbols ?? [];
  const canDownload = Boolean(buildResult && !buildResult.error && !hasBlockingErrors && symbols.length > 0);

  const updateRow = (fileId: string, patch: Partial<Pick<SpriteRow, 'id' | 'title'>>) => {
    setRows((previous) => previous.map((row) => (row.fileId === fileId ? { ...row, ...patch } : row)));
  };

  const moveRow = (fileId: string, direction: -1 | 1) => {
    setRows((previous) => {
      const index = previous.findIndex((row) => row.fileId === fileId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      const [item] = next.splice(index, 1);
      if (!item) return previous;
      next.splice(target, 0, item);
      return next;
    });
  };

  const dropRow = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setRows((previous) => {
      const from = previous.findIndex((row) => row.fileId === sourceId);
      const to = previous.findIndex((row) => row.fileId === targetId);
      if (from < 0 || to < 0) return previous;
      const next = [...previous];
      const [item] = next.splice(from, 1);
      if (!item) return previous;
      next.splice(to, 0, item);
      return next;
    });
  };

  const setOption = <K extends keyof SpriteOptions,>(key: K, value: SpriteOptions[K]) => {
    if (!isPro) {
      openUpgrade(SPRITE_FEATURE);
      return;
    }
    setOptions((previous) => ({ ...previous, [key]: value }));
  };

  const handleDownload = () => {
    if (!buildResult || !canDownload) return;
    downloadText(buildResult.sprite, 'sprite.svg');
    toast.success(`sprite.svg downloaded with ${pluralize(symbols.length, 'symbol')}.`);
    setStatus(`Downloaded sprite.svg — ${symbols.length} symbols, ${formatBytes(buildResult.sprite.length)}`, 'success');
  };

  const handleDownloadUsage = (extension: string, content: string, mime: string) => {
    downloadText(content, safeDownloadName('vectorforge-sprite-usage', extension), mime);
    toast.success('Usage example downloaded.');
  };

  const actions = (
    <>
      <Button
        variant="primary"
        icon={Download}
        onClick={handleDownload}
        disabled={!canDownload}
        title={hasBlockingErrors ? 'Resolve ID errors before downloading' : 'Download the combined sprite.svg'}
      >
        Download sprite.svg
      </Button>
    </>
  );

  const aside = (
    <>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            Sprite options {!isPro ? <ProPill /> : null}
          </h2>
        </div>
        <div className="panel__body">
          {!isPro ? (
            <ProUpsell
              feature={SPRITE_FEATURE}
              text="add ID prefixes, accessible titles, icon optimization, internal-ID prefixing, and minified output."
            />
          ) : null}
          <ProGate feature={SPRITE_FEATURE} className="aside-group">
            <div className="field">
              <label className="field__label" htmlFor="sprite-prefix">
                <span className="field__label-text">ID prefix</span>
              </label>
              <input
                id="sprite-prefix"
                className="input input--mono input--sm"
                value={options.prefix}
                onChange={(event) => setOption('prefix', event.target.value)}
                placeholder="e.g. icon-"
                spellCheck={false}
                aria-invalid={Boolean(prefixError)}
              />
              {prefixError ? (
                <span className="field__error">{prefixError}</span>
              ) : (
                <span className="field__hint">
                  Prepended to every symbol ID, e.g. <code>icon-home</code>.
                </span>
              )}
            </div>

            <Toggle
              checked={options.addTitles}
              onChange={(checked) => setOption('addTitles', checked)}
              label="Accessible titles"
              description="Insert an editable <title> as the first child of every symbol."
            />
            <Toggle
              checked={options.optimizeIcons}
              onChange={(checked) => setOption('optimizeIcons', checked)}
              label="Optimize icons first"
              description="Run each icon through the Balanced SVGO preset before building."
            />
            <Toggle
              checked={options.prefixInternalIds}
              onChange={(checked) => setOption('prefixInternalIds', checked)}
              label="Prefix internal IDs"
              description="Rename gradient, mask, and clip-path IDs per icon so they cannot collide."
            />
            <Toggle
              checked={options.minify}
              onChange={(checked) => setOption('minify', checked)}
              label="Minify output"
              description="Remove indentation and whitespace-only text nodes from the sprite."
            />
          </ProGate>
          {!isPro ? (
            <p className="field__hint">
              Free includes editable symbol IDs, duplicate detection, drag-to-reorder, preview, usage
              snippets, and sprite.svg download.
            </p>
          ) : null}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Build summary</h2>
        </div>
        <div className="panel__body">
          <dl className="kv">
            <div className="kv__row">
              <dt>Icons loaded</dt>
              <dd className="tabular">{validFiles.length}</dd>
            </div>
            <div className="kv__row">
              <dt>Symbols in sprite</dt>
              <dd className="tabular">{symbols.length}</dd>
            </div>
            <div className="kv__row">
              <dt>Output size</dt>
              <dd className="mono tabular">{buildResult && !buildResult.error ? formatBytes(buildResult.sprite.length) : '—'}</dd>
            </div>
            <div className="kv__row">
              <dt>ID status</dt>
              <dd>
                {hasBlockingErrors ? (
                  <span className="text-error">Needs attention</span>
                ) : (
                  <span className="text-success">All IDs valid</span>
                )}
              </dd>
            </div>
            <div className="kv__row">
              <dt>Warnings</dt>
              <dd className="tabular">{warnings.length}</dd>
            </div>
          </dl>
          <p className="field__hint">
            Use the sprite with <code>&lt;use href=&quot;sprite.svg#id&quot;&gt;</code>. Copy a complete
            example from the Usage tab.
          </p>
        </div>
      </section>

      <div className="sidebar-note">
        <Info size={15} aria-hidden="true" />
        <span>
          Tip: symbols keep their own viewBox. Icons without one fall back to width and height, with a
          warning in the output panel.
        </span>
      </div>
    </>
  );

  const usageCode = usage ? usage[usageLanguage] : '';

  return (
    <ToolShell tool={TOOL} actions={actions} aside={aside} onFiles={toolFiles.addFiles}>
      {toolFiles.files.length === 0 ? (
        <ToolOnboarding
          tool={TOOL}
          onFiles={toolFiles.addFiles}
          onOpenWorkspace={() => setPickerOpen(true)}
          hint={`SVG icons · up to ${limits.batchSize} per batch · ${formatBytes(limits.maxFileBytes, 0)} max · built locally`}
        />
      ) : (
        <div className="tool-split">
          <ToolFilesPanel
            files={toolFiles.files}
            activeId={activeId}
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
            {validFiles.length === 0 ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title="No valid SVG icons are open">
                Every file in this tool failed validation. Remove the invalid files and add valid SVGs to
                build a sprite.
              </Notice>
            ) : (
              <>
                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">
                      Icons and symbol IDs
                      <span className="panel-file-name">{pluralize(symbols.length, 'symbol')}</span>
                    </h2>
                  </div>
                  <div className="panel__body panel__body--flush">
                    {validFiles.length === 1 ? (
                      <div className="sprite-single-note">
                        <Info size={15} aria-hidden="true" />
                        <span>Add at least two icons to make a sprite worthwhile — one works too.</span>
                      </div>
                    ) : null}
                    {rowErrors.size > 0 || prefixError ? (
                      <div className="sprite-error-bar">
                        <TriangleAlert size={15} aria-hidden="true" />
                        <span>
                          Fix the highlighted {rowErrors.size === 1 && !prefixError ? 'ID' : 'IDs'} below to
                          enable download. The preview uses temporary cleaned-up IDs until then.
                        </span>
                      </div>
                    ) : null}
                    <ul className="sprite-rows" aria-label="Icons in this sprite">
                      {iconInputs.map((icon, index) => {
                        const row = rows.find((item) => item.fileId === icon.fileId) ?? {
                          fileId: icon.fileId,
                          id: icon.id,
                          title: icon.title ?? baseName(icon.name),
                        };
                        const error = rowErrors.get(icon.fileId);
                        const finalId = `${effectivePrefix}${row.id.trim() || icon.id}`;
                        const isActive = activeId === icon.fileId;
                        const isOver = dragOverId === icon.fileId;
                        return (
                          <li
                            key={icon.fileId}
                            className={cn(
                              'sprite-row',
                              isActive && 'is-active',
                              dragId === icon.fileId && 'is-dragging',
                              isOver && dragId !== icon.fileId && 'is-drag-over',
                            )}
                            onDragOver={(event) => {
                              if (!dragId || dragId === icon.fileId) return;
                              event.preventDefault();
                              event.dataTransfer.dropEffect = 'move';
                              if (dragOverId !== icon.fileId) setDragOverId(icon.fileId);
                            }}
                            onDragLeave={() => {
                              setDragOverId((previous) => (previous === icon.fileId ? null : previous));
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              if (dragId) dropRow(dragId, icon.fileId);
                              setDragId(null);
                              setDragOverId(null);
                            }}
                          >
                            <span
                              className="sprite-row__handle"
                              draggable
                              onDragStart={(event) => {
                                setDragId(icon.fileId);
                                event.dataTransfer.effectAllowed = 'move';
                                try {
                                  event.dataTransfer.setData('text/plain', icon.fileId);
                                } catch {
                                  /* some browsers restrict setData during dragstart */
                                }
                              }}
                              onDragEnd={() => {
                                setDragId(null);
                                setDragOverId(null);
                              }}
                              title="Drag to reorder"
                              aria-hidden="true"
                            >
                              <GripVertical size={16} />
                            </span>
                            <span className="sprite-row__index tabular" aria-hidden="true">
                              {index + 1}
                            </span>
                            <button
                              type="button"
                              className="sprite-row__thumb bg-checker"
                              onClick={() => toolFiles.selectFile(icon.fileId)}
                              aria-label={`Select ${icon.name}`}
                              title={icon.name}
                            >
                              <SvgImage svg={icon.svg} alt="" />
                            </button>
                            <div className="sprite-row__fields">
                              <div className="field">
                                <label className="field__label" htmlFor={`sprite-id-${icon.fileId}`}>
                                  <span className="field__label-text">Symbol ID</span>
                                  <span className="field__value sprite-row__final">#{finalId}</span>
                                </label>
                                <div className="input-group sprite-row__id-group">
                                  {effectivePrefix ? (
                                    <span className="input-prefix" aria-hidden="true">
                                      {effectivePrefix}
                                    </span>
                                  ) : null}
                                  <input
                                    id={`sprite-id-${icon.fileId}`}
                                    className="input input--mono input--sm"
                                    value={row.id}
                                    onChange={(event) => updateRow(icon.fileId, { id: event.target.value })}
                                    onFocus={(event) => event.currentTarget.select()}
                                    spellCheck={false}
                                    autoComplete="off"
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? `sprite-id-error-${icon.fileId}` : undefined}
                                  />
                                </div>
                                {error ? (
                                  <span className="field__error" id={`sprite-id-error-${icon.fileId}`}>
                                    {error}
                                  </span>
                                ) : null}
                              </div>
                              {effectiveOptions.addTitles ? (
                                <div className="field">
                                  <label className="field__label" htmlFor={`sprite-title-${icon.fileId}`}>
                                    <span className="field__label-text">Accessible title</span>
                                  </label>
                                  <input
                                    id={`sprite-title-${icon.fileId}`}
                                    className="input input--sm"
                                    value={row.title}
                                    onChange={(event) => updateRow(icon.fileId, { title: event.target.value })}
                                    placeholder={baseName(icon.name)}
                                    autoComplete="off"
                                  />
                                </div>
                              ) : null}
                            </div>
                            <div className="sprite-row__actions">
                              <Tooltip label="Move up" side="top">
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--icon btn--sm"
                                  onClick={() => moveRow(icon.fileId, -1)}
                                  disabled={index === 0}
                                  aria-label={`Move ${icon.name} up`}
                                >
                                  <ArrowUp size={15} aria-hidden="true" />
                                </button>
                              </Tooltip>
                              <Tooltip label="Move down" side="top">
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--icon btn--sm"
                                  onClick={() => moveRow(icon.fileId, 1)}
                                  disabled={index === iconInputs.length - 1}
                                  aria-label={`Move ${icon.name} down`}
                                >
                                  <ArrowDown size={15} aria-hidden="true" />
                                </button>
                              </Tooltip>
                              <Tooltip label="Remove from sprite" side="left">
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--icon btn--sm"
                                  onClick={() => toolFiles.removeFile(icon.fileId)}
                                  aria-label={`Remove ${icon.name} from the sprite`}
                                >
                                  <Trash2 size={15} aria-hidden="true" />
                                </button>
                              </Tooltip>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="panel__foot">
                    <span className="field__hint">
                      Drag the handle or use the arrows to change symbol order. Click a thumbnail to select
                      the icon in the file list.
                    </span>
                  </div>
                </section>

                {warnings.length > 0 ? (
                  <Notice tone="warning" icon={<TriangleAlert size={18} />} title={`${pluralize(warnings.length, 'warning')}`}>
                    <ul className="clean-list">
                      {warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </Notice>
                ) : null}

                <section className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">Sprite output</h2>
                    <div className="row">
                      {tab === 'usage' && usage ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Download}
                          onClick={() =>
                            handleDownloadUsage(
                              usageLanguage === 'html' ? '.html' : usageLanguage === 'react' ? '.tsx' : '.css',
                              usageCode,
                              usageLanguage === 'html' ? 'text/html' : usageLanguage === 'react' ? 'text/plain' : 'text/css',
                            )
                          }
                        >
                          Download example
                        </Button>
                      ) : null}
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Download}
                        onClick={handleDownload}
                        disabled={!canDownload}
                      >
                        Download sprite
                      </Button>
                    </div>
                  </div>
                  <div className="panel__body panel__body--flush">
                    <Tabs
                      tabs={[
                        { id: 'preview', label: 'Preview' },
                        { id: 'usage', label: 'Usage' },
                        { id: 'source', label: 'Source' },
                      ]}
                      value={tab}
                      onChange={(id) => setTab(id as OutputTab)}
                      ariaLabel="Sprite output views"
                      idPrefix="sprite-out"
                      className="result-tabs"
                    />
                    <div
                      role="tabpanel"
                      id="sprite-out-panel-preview"
                      aria-labelledby="sprite-out-tab-preview"
                      hidden={tab !== 'preview'}
                      className="result-tab-panel"
                    >
                      {buildResult?.error ? (
                        <Notice tone="error" icon={<TriangleAlert size={18} />} title="The sprite could not be built">
                          {buildResult.error}
                        </Notice>
                      ) : (
                        <>
                          <SvgPreview
                            svg={previewSvg}
                            alt={`Sprite sheet preview with ${symbols.length} symbols`}
                            background="checker"
                            checkerboard={appSettings.checkerboard}
                            className="sprite-preview"
                          />
                          <div className="sprite-ids">
                            <span className="sprite-ids__label">Symbol IDs</span>
                            <div className="chips">
                              {symbols.map((symbol) => (
                                <span className="chip" key={symbol.id}>
                                  #{symbol.id}
                                </span>
                              ))}
                            </div>
                          </div>
                          <p className="sprite-preview-note">
                            Preview sheet generated from the sprite’s symbols. Each icon keeps its own
                            viewBox and the sheet is sanitized before rendering.
                          </p>
                        </>
                      )}
                    </div>
                    <div
                      role="tabpanel"
                      id="sprite-out-panel-usage"
                      aria-labelledby="sprite-out-tab-usage"
                      hidden={tab !== 'usage'}
                      className="result-tab-panel result-tab-panel--pad"
                    >
                      <SegmentedControl
                        options={[
                          { value: 'html', label: 'HTML' },
                          { value: 'react', label: 'React' },
                          { value: 'css', label: 'CSS' },
                        ]}
                        value={usageLanguage}
                        onChange={(value) => setUsageLanguage(value as UsageLanguage)}
                        ariaLabel="Usage example language"
                      />
                      <CodeBlock
                        code={usageCode}
                        language="plain"
                        title={
                          usageLanguage === 'html'
                            ? 'HTML <use> snippet'
                            : usageLanguage === 'react'
                              ? 'React component example'
                              : 'Helper CSS'
                        }
                        copyLabel="Copy usage example"
                        copySuccessMessage="Usage example copied to clipboard."
                        maxHeight={340}
                        className="code-block--flush"
                      />
                    </div>
                    <div
                      role="tabpanel"
                      id="sprite-out-panel-source"
                      aria-labelledby="sprite-out-tab-source"
                      hidden={tab !== 'source'}
                      className="result-tab-panel"
                    >
                      <CodeBlock
                        code={buildResult?.sprite ?? ''}
                        language="xml"
                        title="sprite.svg"
                        copyLabel="Copy sprite SVG"
                        copySuccessMessage="Sprite SVG copied to clipboard."
                        maxHeight={420}
                        className="code-block--flush"
                        ariaLabel="Generated sprite SVG source"
                      />
                    </div>
                  </div>
                </section>
              </>
            )}

            {!isPro ? (
              <div className="tool-next">
                <span className="tool-next__label">Need production-ready sprites?</span>
                <button type="button" className="btn btn--ghost btn--sm text-primary" onClick={() => openUpgrade(SPRITE_FEATURE)}>
                  Explore Pro sprite options
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {toolFiles.isReading ? (
        <div className="tool-busy" role="status">
          <Spinner /> Reading files…
        </div>
      ) : null}

      <WorkspaceFilePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={toolFiles.addExisting}
        excludeIds={toolFiles.files.map((file) => file.id)}
        title="Add SVG icons to the sprite builder"
      />
    </ToolShell>
  );
}
