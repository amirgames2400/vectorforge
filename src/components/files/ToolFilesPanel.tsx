import { useRef } from 'react';
import { FileCode2, FileWarning, FolderOpen, Trash2, Upload, X } from 'lucide-react';
import type { SvgFile } from '@/types';
import { Tooltip } from '@/components/common/Tooltip';
import { formatBytes } from '@/utils/format';
import { cn } from '@/utils/misc';

interface ToolFilesPanelProps {
  files: SvgFile[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  /** Called with newly picked files from the device (validated by the tool's intake). */
  onAddFiles: (files: File[]) => void;
  onOpenPicker: () => void;
  canAddMore: boolean;
  isReading?: boolean;
  batchLimit: number;
  maxFileBytes: number;
  planName: string;
}

/**
 * Compact file manager shown beside every tool: add files from the device or
 * workspace, switch the active file, and remove files individually or all at once.
 */
export function ToolFilesPanel({
  files,
  activeId,
  onSelect,
  onRemove,
  onClear,
  onAddFiles,
  onOpenPicker,
  canAddMore,
  isReading = false,
  batchLimit,
  maxFileBytes,
  planName,
}: ToolFilesPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const validCount = files.filter((file) => !file.error).length;
  const invalidCount = files.length - validCount;

  return (
    <div className="file-panel file-col">
      <div className="file-panel__head">
        <span className="file-panel__title">
          Files
          <span className="file-panel__count">{files.length}</span>
        </span>
        <div className="row" style={{ gap: 2 }}>
          <Tooltip label={canAddMore ? 'Add files from device' : `Batch limit reached (${batchLimit})`}>
            <button
              type="button"
              className="btn btn--ghost btn--icon btn--sm"
              onClick={() => inputRef.current?.click()}
              disabled={!canAddMore || isReading}
              aria-label="Add files from device"
            >
              <Upload size={16} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip label="Add from workspace or recent">
            <button
              type="button"
              className="btn btn--ghost btn--icon btn--sm"
              onClick={onOpenPicker}
              aria-label="Add from workspace or recent"
            >
              <FolderOpen size={16} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip label="Remove all files from this tool">
            <button
              type="button"
              className="btn btn--ghost btn--icon btn--sm"
              onClick={onClear}
              disabled={files.length === 0}
              aria-label="Remove all files from this tool"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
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
            if (picked.length > 0) onAddFiles(picked);
          }}
        />
      </div>

      {files.length === 0 ? (
        <p className="file-panel__empty">No files are open in this tool yet.</p>
      ) : (
        <ul className="file-list" aria-label="Files open in this tool">
          {files.map((file) => {
            const active = file.id === activeId;
            const hasError = Boolean(file.error);
            return (
              <li
                key={file.id}
                className={cn('file-item', active && 'is-active', hasError && 'has-error')}
              >
                <button
                  type="button"
                  className="file-item__main"
                  onClick={() => onSelect(file.id)}
                  aria-current={active ? 'true' : undefined}
                  title={hasError ? file.error : file.name}
                >
                  {hasError ? (
                    <FileWarning size={17} className="file-item__icon" aria-hidden="true" />
                  ) : (
                    <FileCode2 size={17} className="file-item__icon" aria-hidden="true" />
                  )}
                  <span className="file-item__text">
                    <span className="file-item__name">{file.name}</span>
                    <span className="file-item__meta">
                      {hasError ? (
                        <span className="truncate">Invalid · {file.error}</span>
                      ) : (
                        <span>{formatBytes(file.size)}</span>
                      )}
                      {active && !hasError ? (
                        <span className="file-item__state" aria-hidden="true">
                          ●
                        </span>
                      ) : null}
                    </span>
                  </span>
                </button>
                <Tooltip label={`Remove ${file.name}`} side="left">
                  <button
                    type="button"
                    className="btn btn--ghost btn--icon btn--sm file-item__remove"
                    onClick={() => onRemove(file.id)}
                    aria-label={`Remove ${file.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      )}

      <div className="file-panel__foot">
        <span className="file-panel__hint">
          {validCount} of {batchLimit} valid {batchLimit === 1 ? 'file' : 'files'} · {planName} plan ·{' '}
          {formatBytes(maxFileBytes, 0)} max
        </span>
        {invalidCount > 0 ? (
          <span className="file-panel__hint text-error">
            {invalidCount} invalid {invalidCount === 1 ? 'file is' : 'files are'} listed but skipped
            during processing.
          </span>
        ) : null}
      </div>
    </div>
  );
}
