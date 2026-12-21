import { useEffect, useMemo, useState } from 'react';
import { Clock3, FileCode2, FileWarning, FolderOpen } from 'lucide-react';
import type { SvgFile } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/primitives';
import { Tabs } from '@/components/common/Tabs';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { formatBytes, formatRelativeTime } from '@/utils/format';

interface WorkspaceFilePickerProps {
  open: boolean;
  onClose: () => void;
  onPick: (files: SvgFile[]) => void;
  /** Hide files that are already open in the tool. */
  excludeIds?: string[];
  title?: string;
}

type PickerTab = 'workspace' | 'recent';

function PickerDialog({ onClose, onPick, excludeIds = [], title = 'Add from workspace' }: Omit<WorkspaceFilePickerProps, 'open'>) {
  const { files, recentFiles, reopenRecent } = useWorkspace();
  const [tab, setTab] = useState<PickerTab>('workspace');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const available = useMemo(
    () => files.filter((file) => !file.error && !excludeIds.includes(file.id)),
    [files, excludeIds],
  );
  const availableRecent = useMemo(
    () => recentFiles.filter((file) => !excludeIds.includes(file.id)),
    [recentFiles, excludeIds],
  );

  useEffect(() => {
    setSelected(new Set());
  }, [tab]);

  const currentIds = tab === 'workspace' ? available.map((file) => file.id) : availableRecent.map((file) => file.id);
  const selectedIds = Array.from(selected).filter((id) => currentIds.includes(id));

  const toggle = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePick = () => {
    if (selectedIds.length === 0) return;
    if (tab === 'workspace') {
      const picked = available.filter((file) => selected.has(file.id));
      onPick(picked);
    } else {
      const picked: SvgFile[] = [];
      for (const id of selectedIds) {
        const reopened = reopenRecent(id);
        if (reopened) picked.push(reopened);
      }
      onPick(picked);
    }
    onClose();
  };

  const allSelected = currentIds.length > 0 && selectedIds.length === currentIds.length;
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(currentIds));
  };

  const tabs = [
    { id: 'workspace', label: 'Workspace', icon: FolderOpen, count: available.length },
    { id: 'recent', label: 'Recent', icon: Clock3, count: availableRecent.length },
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description="Reuse files that were already added to VectorForge. Nothing is re-uploaded or copied twice."
      size="lg"
      footer={
        <>
          <span className="picker-footer-count">
            {selectedIds.length === 0 ? 'No files selected' : `${selectedIds.length} selected`}
          </span>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handlePick}
            disabled={selectedIds.length === 0}
            data-autofocus
          >
            Add selected{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </Button>
        </>
      }
    >
      <Tabs
        tabs={tabs}
        value={tab}
        onChange={(id) => setTab(id as PickerTab)}
        ariaLabel="File source"
        idPrefix="picker"
        className="picker-tabs"
      />
      <div role="tabpanel" id={`picker-panel-${tab}`} aria-labelledby={`picker-tab-${tab}`}>
        {tab === 'workspace' ? (
          available.length === 0 ? (
            <EmptyState
              icon={<FolderOpen size={20} aria-hidden="true" />}
              title="No workspace files yet"
              text="Add SVG files from your device first. They will appear here and on the dashboard for every tool to reuse."
            />
          ) : (
            <>
              <div className="picker-toolbar">
                <button type="button" className="btn btn--ghost btn--sm" onClick={toggleAll}>
                  {allSelected ? 'Clear selection' : 'Select all'}
                </button>
              </div>
              <div className="picker-list">
                {available.map((file) => (
                  <label className="picker-row" key={file.id}>
                    <input
                      type="checkbox"
                      checked={selected.has(file.id)}
                      onChange={() => toggle(file.id)}
                    />
                    <FileCode2 size={17} className="picker-row__icon" aria-hidden="true" />
                    <span className="picker-row__text">
                      <span className="picker-row__name">{file.name}</span>
                      <span className="picker-row__meta">
                        {formatBytes(file.size)} · added {formatRelativeTime(file.addedAt)}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )
        ) : availableRecent.length === 0 ? (
          <EmptyState
            icon={<Clock3 size={20} aria-hidden="true" />}
            title="No recent files"
            text="Files you open are remembered here when “Save recent files” is on in Settings."
          />
        ) : (
          <>
            <div className="picker-toolbar">
              <button type="button" className="btn btn--ghost btn--sm" onClick={toggleAll}>
                {allSelected ? 'Clear selection' : 'Select all'}
              </button>
            </div>
            <div className="picker-list">
              {availableRecent.map((file) => (
                <label className="picker-row" key={file.id}>
                  <input
                    type="checkbox"
                    checked={selected.has(file.id)}
                    onChange={() => toggle(file.id)}
                  />
                  <Clock3 size={17} className="picker-row__icon" aria-hidden="true" />
                  <span className="picker-row__text">
                    <span className="picker-row__name">{file.name}</span>
                    <span className="picker-row__meta">
                      {formatBytes(file.size)} · {formatRelativeTime(file.addedAt)}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        <p className="picker-note">
          <FileWarning size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Only valid SVG files are listed. Workspace files are kept in memory for this browser session;
          recent files are stored locally on this device.
        </p>
      </div>
    </Modal>
  );
}

export function WorkspaceFilePicker({ open, ...rest }: WorkspaceFilePickerProps) {
  if (!open) return null;
  return <PickerDialog {...rest} />;
}
