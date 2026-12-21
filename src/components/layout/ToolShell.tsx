import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Upload } from 'lucide-react';
import type { ToolDefinition } from '@/content/tools';
import { cn } from '@/utils/misc';

interface ToolShellProps {
  tool: ToolDefinition;
  actions?: ReactNode;
  aside: ReactNode;
  /** Place the aside below the main column on medium screens. */
  asideLast?: boolean;
  children: ReactNode;
  /** Called when files are dropped anywhere on the tool page. */
  onFiles?: (files: File[]) => void;
}

/**
 * Shared layout for the six tools: header with title and actions, a main work
 * area, an options aside, and a full-page drop overlay while dragging files.
 */
export function ToolShell({ tool, actions, aside, asideLast = false, children, onFiles }: ToolShellProps) {
  const Icon = tool.icon;
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const handleDragEnd = () => {
      depth.current = 0;
      setDragging(false);
    };
    window.addEventListener('dragend', handleDragEnd);
    window.addEventListener('drop', handleDragEnd);
    return () => {
      window.removeEventListener('dragend', handleDragEnd);
      window.removeEventListener('drop', handleDragEnd);
    };
  }, []);

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!onFiles || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!onFiles || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!onFiles) return;
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!onFiles) return;
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  };

  return (
    <div
      className={cn('tool-page', dragging && 'is-dragging')}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="tool-header">
        <div className="tool-header__main">
          <span className="tool-header__icon" aria-hidden="true">
            <Icon size={20} />
          </span>
          <div>
            <h1 className="tool-header__title">{tool.name}</h1>
            <p className="tool-header__desc">{tool.tagline}</p>
          </div>
        </div>
        {actions ? <div className="tool-header__actions">{actions}</div> : null}
      </header>

      <div className={cn('tool-body', asideLast && 'tool-body--aside-last')}>
        <div className="tool-main">{children}</div>
        <aside className="tool-aside" aria-label={`${tool.name} options`}>
          {aside}
        </aside>
      </div>

      {dragging ? (
        <div className="tool-drop-overlay" aria-hidden="true">
          <div className="tool-drop-overlay__card">
            <Upload size={26} aria-hidden="true" />
            <span className="tool-drop-overlay__title">Drop SVG files to add them</span>
            <span className="tool-drop-overlay__hint">They are validated and processed locally.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
