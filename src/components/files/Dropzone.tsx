import { useRef, useState, type DragEvent } from 'react';
import { FolderOpen, Upload } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { cn } from '@/utils/misc';

interface DropzoneProps {
  onFiles: (files: File[]) => void;
  /** Opens the workspace / recent file picker. Omit to hide the button. */
  onOpenWorkspace?: () => void;
  compact?: boolean;
  disabled?: boolean;
  /** Descriptive line under the title, e.g. size and batch limits. */
  hint?: string;
  title?: string;
  browseLabel?: string;
  workspaceLabel?: string;
}

export function Dropzone({
  onFiles,
  onOpenWorkspace,
  compact = false,
  disabled = false,
  hint = 'SVG only · processed locally in your browser',
  title = 'Drop SVG files here',
  browseLabel = 'Browse files',
  workspaceLabel = 'From workspace',
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  };

  return (
    <div
      className={cn('dropzone', compact && 'dropzone--compact', dragging && 'is-dragging', disabled && 'is-disabled')}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".svg,image/svg+xml"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
      <button
        type="button"
        className="dropzone__zone"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-label={`${title}. ${browseLabel}.`}
      >
        <span className="dropzone__icon">
          <Upload size={compact ? 17 : 19} aria-hidden="true" />
        </span>
        <span className="dropzone__title">{dragging ? 'Release to add files' : title}</span>
        <span className="dropzone__hint">{hint}</span>
      </button>
      <div className="dropzone__actions">
        <Button
          variant="secondary"
          size="sm"
          icon={Upload}
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          {browseLabel}
        </Button>
        {onOpenWorkspace ? (
          <Button variant="ghost" size="sm" icon={FolderOpen} onClick={onOpenWorkspace} disabled={disabled}>
            {workspaceLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
