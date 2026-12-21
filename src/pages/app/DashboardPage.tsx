import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileCode2,
  FileWarning,
  Files,
  FolderOpen,
  History,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { RecentFile, SvgFile } from '@/types';
import { TOOLS, getTool } from '@/content/tools';
import { MAX_WORKSPACE_FILES, useWorkspace } from '@/contexts/WorkspaceContext';
import { usePlan } from '@/contexts/PlanContext';
import { useStatus } from '@/contexts/StatusContext';
import { useToast } from '@/contexts/ToastContext';
import { useSvgIntake } from '@/hooks/useSvgIntake';
import { useSeo } from '@/hooks/useSeo';
import { Dropzone } from '@/components/files/Dropzone';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/primitives';
import { Tooltip } from '@/components/common/Tooltip';
import { formatBytes, formatRelativeTime, pluralize } from '@/utils/format';
import { cn } from '@/utils/misc';

/* -------------------------------------------------------------------------- */
/* Session file row                                                           */
/* -------------------------------------------------------------------------- */

function OpenInMenu({ file }: { file: SvgFile }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const openTool = (toolId: (typeof TOOLS)[number]['id']) => {
    const tool = getTool(toolId);
    setOpen(false);
    navigate(tool.appPath, { state: { fileIds: [file.id] } });
    toast.info(`Opening ${file.name} in ${tool.name}.`);
  };

  if (file.error) {
    return (
      <span className="dash-file__invalid-note">
        <AlertTriangle size={14} aria-hidden="true" />
        Fix or remove to use in tools
      </span>
    );
  }

  return (
    <div className="open-in" ref={wrapRef}>
      <button
        type="button"
        className="btn btn--secondary btn--sm open-in__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Open in
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open ? (
        <div className="open-in__menu" role="menu" aria-label={`Open ${file.name} in a tool`}>
          <span className="open-in__menu-label">Open in tool</span>
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                role="menuitem"
                className="open-in__item"
                onClick={() => openTool(tool.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span className="open-in__item-text">
                  <span className="open-in__item-name">{tool.name}</span>
                  <span className="open-in__item-desc">{tool.tagline}</span>
                </span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                  */
/* -------------------------------------------------------------------------- */

export function DashboardPage() {
  const {
    files,
    recentFiles,
    removeFile,
    clearFiles,
    removeRecent,
    clearRecent,
    reopenRecent,
  } = useWorkspace();
  const { plan, isPro, limits } = usePlan();
  const intake = useSvgIntake();
  const toast = useToast();
  const { setStatus } = useStatus();

  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState<'files' | 'recent' | null>(null);

  useSeo({
    title: 'Workspace — VectorForge',
    description: 'Your local SVG workspace: add files, open them in any tool, and revisit recent files.',
    rawTitle: true,
  });

  useEffect(() => {
    setStatus(
      files.length > 0
        ? `${pluralize(files.length, 'file')} in the workspace`
        : 'Workspace ready',
      'idle',
      `${plan.name} plan`,
    );
  }, [files.length, plan.name, setStatus]);

  const validFiles = useMemo(() => files.filter((file) => !file.error), [files]);
  const invalidFiles = files.length - validFiles.length;
  const totalBytes = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);

  const handleFiles = useCallback(
    async (incoming: File[]) => {
      if (incoming.length === 0) return;
      setBusy(true);
      try {
        // The dashboard holds the whole session workspace, so it only enforces
        // the workspace cap (40 files) and the per-file size limit.
        const added = await intake(incoming, 0, Number.POSITIVE_INFINITY);
        if (added.length > 0) {
          setStatus(
            `${pluralize(added.length, 'file')} added to the workspace`,
            added.some((file) => file.error) ? 'error' : 'success',
            `${plan.name} plan · ${formatBytes(limits.maxFileBytes, 0)} max per file`,
          );
        }
      } finally {
        setBusy(false);
      }
    },
    [intake, limits.maxFileBytes, plan.name, setStatus],
  );

  const handleReopen = (recent: RecentFile) => {
    const reopened = reopenRecent(recent.id);
    if (!reopened) {
      toast.error(
        `Could not reopen ${recent.name}. The workspace may be full (${MAX_WORKSPACE_FILES} files) or this recent file is unavailable.`,
      );
      return;
    }
    toast.success(`${recent.name} is back in the workspace.`);
    setStatus(`Reopened ${recent.name}`, 'success', 'From recent files');
  };

  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="dash">
      <header className="dash-header">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            {plan.name} plan
          </span>
          <h1 className="dash-header__title">Workspace</h1>
          <p className="dash-header__text">
            Add SVG files once, then open them in any tool. Everything stays in this browser and
            disappears when you close the tab.
          </p>
        </div>
        <div className="dash-header__actions">
          <input
            ref={inputRef}
            type="file"
            accept=".svg,image/svg+xml"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (picked.length > 0) void handleFiles(picked);
            }}
          />
          <Button variant="primary" icon={Upload} loading={busy} onClick={() => inputRef.current?.click()}>
            Add SVG files
          </Button>
          <Link to="/app/settings" className="btn btn--ghost btn--sm dash-header__settings">
            Settings
          </Link>
        </div>
      </header>

      <section className="dash-stats" aria-label="Workspace summary">
        <div className="dash-stat">
          <span className="dash-stat__icon" aria-hidden="true">
            <Files size={17} />
          </span>
          <div>
            <span className="dash-stat__value tabular">{files.length}</span>
            <span className="dash-stat__label">
              session {files.length === 1 ? 'file' : 'files'} · {formatBytes(totalBytes)}
            </span>
          </div>
        </div>
        <div className="dash-stat">
          <span className="dash-stat__icon dash-stat__icon--success" aria-hidden="true">
            <CheckCircle2 size={17} />
          </span>
          <div>
            <span className="dash-stat__value tabular">{validFiles.length}</span>
            <span className="dash-stat__label">
              ready for tools{invalidFiles > 0 ? ` · ${invalidFiles} invalid` : ''}
            </span>
          </div>
        </div>
        <div className="dash-stat">
          <span className="dash-stat__icon dash-stat__icon--muted" aria-hidden="true">
            <History size={17} />
          </span>
          <div>
            <span className="dash-stat__value tabular">{recentFiles.length}</span>
            <span className="dash-stat__label">recent files saved locally</span>
          </div>
        </div>
        <div className="dash-stat">
          <span className="dash-stat__icon dash-stat__icon--accent" aria-hidden="true">
            <ShieldCheck size={17} />
          </span>
          <div>
            <span className="dash-stat__value">{isPro ? 'Pro' : 'Free'}</span>
            <span className="dash-stat__label">
              {isPro
                ? '25 per batch · 10 MB max'
                : '3 per batch · 2 MB max'}
            </span>
          </div>
        </div>
      </section>

      <section className="panel dash-drop-panel">
        <div className="panel__body">
          <Dropzone
            onFiles={(picked) => void handleFiles(picked)}
            disabled={busy}
            title="Drop SVG files to add them to your workspace"
            hint={`SVG only · ${formatBytes(limits.maxFileBytes, 0)} max per file · up to ${MAX_WORKSPACE_FILES} files in the workspace · ${limits.batchSize} files per tool batch on ${plan.name}`}
          />
        </div>
      </section>

      <section className="dash-section" aria-labelledby="dash-tools-title">
        <div className="dash-section__head">
          <div>
            <h2 className="dash-section__title" id="dash-tools-title">
              Tools
            </h2>
            <p className="dash-section__sub">
              All six tools work on {plan.name}. Open one directly or hand a file over from the list
              below.
            </p>
          </div>
          <Link to="/tools" className="text-link">
            Compare tools
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="dash-tools">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link key={tool.id} to={tool.appPath} className="dash-tool">
                <span className="dash-tool__icon" aria-hidden="true">
                  <Icon size={19} />
                </span>
                <span className="dash-tool__body">
                  <span className="dash-tool__name">{tool.name}</span>
                  <span className="dash-tool__desc">{tool.tagline}</span>
                </span>
                <ArrowRight size={16} className="dash-tool__arrow" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="dash-columns">
        <section className="panel dash-panel" aria-labelledby="dash-files-title">
          <div className="panel__head">
            <div>
              <h2 className="panel__title" id="dash-files-title">
                Session files <span className="file-panel__count">{files.length}</span>
              </h2>
              <p className="panel__description">
                In memory for this tab · up to {MAX_WORKSPACE_FILES} files
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              onClick={() => setConfirmClear('files')}
              disabled={files.length === 0}
            >
              Clear all
            </Button>
          </div>
          <div className="panel__body panel__body--flush">
            {files.length === 0 ? (
              <div className="dash-empty">
                <EmptyState
                  icon={<FolderOpen size={22} />}
                  title="No files in this session yet"
                  text="Drop SVG files above, or use Add SVG files. Invalid files will be listed here with a clear error so you can remove them."
                />
              </div>
            ) : (
              <ul className="dash-file-list" aria-label="Session files">
                {files.map((file) => {
                  const hasError = Boolean(file.error);
                  return (
                    <li key={file.id} className={cn('dash-file', hasError && 'has-error')}>
                      <span className={cn('dash-file__icon', hasError && 'dash-file__icon--error')} aria-hidden="true">
                        {hasError ? <FileWarning size={19} /> : <FileCode2 size={19} />}
                      </span>
                      <div className="dash-file__main">
                        <span className="dash-file__name" title={file.name}>
                          {file.name}
                        </span>
                        {hasError ? (
                          <span className="dash-file__error" role="alert">
                            {file.error}
                          </span>
                        ) : (
                          <span className="dash-file__meta">
                            {formatBytes(file.size)} · added {formatRelativeTime(file.addedAt)}
                          </span>
                        )}
                      </div>
                      <div className="dash-file__actions">
                        <OpenInMenu file={file} />
                        <Tooltip label={`Remove ${file.name}`} side="left">
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon btn--sm"
                            onClick={() => {
                              removeFile(file.id);
                              setStatus(`Removed ${file.name} from the workspace`, 'idle');
                            }}
                            aria-label={`Remove ${file.name}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </Tooltip>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="panel dash-panel" aria-labelledby="dash-recent-title">
          <div className="panel__head">
            <div>
              <h2 className="panel__title" id="dash-recent-title">
                Recent files <span className="file-panel__count">{recentFiles.length}</span>
              </h2>
              <p className="panel__description">
                Saved on this device only · up to 8 files · never uploaded
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              onClick={() => setConfirmClear('recent')}
              disabled={recentFiles.length === 0}
            >
              Clear recent
            </Button>
          </div>
          <div className="panel__body panel__body--flush">
            {recentFiles.length === 0 ? (
              <div className="dash-empty">
                <EmptyState
                  icon={<Clock3 size={22} />}
                  title="No recent files"
                  text="Valid SVG files you add are remembered here so you can reopen them later. You can turn this off in Settings."
                />
              </div>
            ) : (
              <ul className="dash-file-list" aria-label="Recent files">
                {recentFiles.map((recent) => (
                  <li key={recent.id} className="dash-file">
                    <span className="dash-file__icon dash-file__icon--recent" aria-hidden="true">
                      <Clock3 size={19} />
                    </span>
                    <div className="dash-file__main">
                      <span className="dash-file__name" title={recent.name}>
                        {recent.name}
                      </span>
                      <span className="dash-file__meta">
                        {formatBytes(recent.size)} · {formatRelativeTime(recent.addedAt)}
                      </span>
                    </div>
                    <div className="dash-file__actions">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={FolderOpen}
                        onClick={() => handleReopen(recent)}
                      >
                        Reopen
                      </Button>
                      <Tooltip label={`Remove ${recent.name} from recent files`} side="left">
                        <button
                          type="button"
                          className="btn btn--ghost btn--icon btn--sm"
                          onClick={() => removeRecent(recent.id)}
                          aria-label={`Remove ${recent.name} from recent files`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="panel__foot">
            <span className="field__hint">
              <ShieldCheck size={13} aria-hidden="true" /> Recent files live in localStorage and can be
              cleared any time.
            </span>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmClear === 'files'}
        onClose={() => setConfirmClear(null)}
        title="Clear all session files?"
        description="This removes every file from the in-memory workspace for this tab. Recent files are kept unless you clear them separately."
        confirmLabel="Clear session files"
        onConfirm={() => {
          const count = files.length;
          clearFiles();
          toast.info(`${pluralize(count, 'file')} removed from the workspace session.`);
          setStatus('Workspace cleared', 'idle');
        }}
      />

      <ConfirmDialog
        open={confirmClear === 'recent'}
        onClose={() => setConfirmClear(null)}
        title="Clear recent files?"
        description="This deletes the locally saved copies of your recent files from this browser. Files already open in the workspace are not affected."
        confirmLabel="Clear recent files"
        onConfirm={() => {
          clearRecent();
          toast.info('Recent files cleared from this device.');
          setStatus('Recent files cleared', 'idle');
        }}
      />
    </div>
  );
}
