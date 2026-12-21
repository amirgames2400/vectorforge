import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { RecentFile, SvgFile } from '@/types';
import { removeStorage } from '@/utils/storage';
import { sameFile, uniqueId } from '@/utils/misc';
import {
  addRecentFile,
  loadRecentFiles,
  persistRecentFiles,
  RECENT_STORAGE_KEY,
} from '@/services/file/recent';
import { useSettings } from './SettingsContext';

export const MAX_WORKSPACE_FILES = 40;

export type NewWorkspaceFile = Pick<SvgFile, 'name' | 'size' | 'content' | 'error'>;

export interface AddFilesResult {
  added: SvgFile[];
  reused: SvgFile[];
  rejected: number;
}

interface WorkspaceContextValue {
  /** Files added during this browser session. Kept in memory only. */
  files: SvgFile[];
  recentFiles: RecentFile[];
  addFiles: (inputs: NewWorkspaceFile[]) => AddFilesResult;
  removeFile: (id: string) => void;
  clearFiles: () => void;
  removeRecent: (id: string) => void;
  clearRecent: () => void;
  reopenRecent: (id: string) => SvgFile | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [files, setFiles] = useState<SvgFile[]>([]);
  const filesRef = useRef<SvgFile[]>(files);
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>(() => loadRecentFiles());
  const recentRef = useRef<RecentFile[]>(recentFiles);
  const saveRecentRef = useRef(settings.saveRecent);
  saveRecentRef.current = settings.saveRecent;

  const commitFiles = useCallback((next: SvgFile[]) => {
    filesRef.current = next;
    setFiles(next);
  }, []);

  const commitRecent = useCallback((next: RecentFile[]) => {
    recentRef.current = next;
    setRecentFiles(next);
    persistRecentFiles(next);
  }, []);

  const addFiles = useCallback(
    (inputs: NewWorkspaceFile[]): AddFilesResult => {
      const next = [...filesRef.current];
      const added: SvgFile[] = [];
      const reused: SvgFile[] = [];
      let rejected = 0;

      for (const input of inputs) {
        const existing = next.find(
          (file) =>
            sameFile(file, input) &&
            Boolean(file.error) === Boolean(input.error) &&
            file.size === input.size,
        );
        if (existing) {
          reused.push(existing);
          continue;
        }
        if (next.length >= MAX_WORKSPACE_FILES) {
          rejected += 1;
          continue;
        }
        const file: SvgFile = {
          id: uniqueId('svg'),
          name: input.name,
          size: input.size,
          content: input.content,
          error: input.error,
          addedAt: Date.now(),
        };
        next.push(file);
        added.push(file);
      }

      if (added.length > 0 || rejected > 0) commitFiles(next);

      if (saveRecentRef.current) {
        const validAdded = added.filter((file) => !file.error && file.content.length > 0);
        if (validAdded.length > 0) {
          let recent = recentRef.current;
          for (const file of validAdded) {
            recent = addRecentFile(recent, {
              id: file.id,
              name: file.name,
              size: file.size,
              content: file.content,
              addedAt: file.addedAt,
            });
          }
          if (recent !== recentRef.current) commitRecent(recent);
        }
      }

      return { added, reused, rejected };
    },
    [commitFiles, commitRecent],
  );

  const removeFile = useCallback(
    (id: string) => {
      commitFiles(filesRef.current.filter((file) => file.id !== id));
    },
    [commitFiles],
  );

  const clearFiles = useCallback(() => {
    commitFiles([]);
  }, [commitFiles]);

  const removeRecent = useCallback(
    (id: string) => {
      commitRecent(recentRef.current.filter((file) => file.id !== id));
    },
    [commitRecent],
  );

  const clearRecent = useCallback(() => {
    recentRef.current = [];
    setRecentFiles([]);
    removeStorage(RECENT_STORAGE_KEY);
  }, []);

  const reopenRecent = useCallback(
    (id: string): SvgFile | null => {
      const recent = recentRef.current.find((file) => file.id === id);
      if (!recent) return null;
      const result = addFiles([
        { name: recent.name, size: recent.size, content: recent.content },
      ]);
      return result.reused[0] ?? result.added[0] ?? null;
    },
    [addFiles],
  );

  // If the user turns off "Save recent files", clear the stored copy right away.
  useEffect(() => {
    if (!settings.saveRecent && recentRef.current.length > 0) {
      recentRef.current = [];
      setRecentFiles([]);
      removeStorage(RECENT_STORAGE_KEY);
    }
  }, [settings.saveRecent]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      files,
      recentFiles,
      addFiles,
      removeFile,
      clearFiles,
      removeRecent,
      clearRecent,
      reopenRecent,
    }),
    [files, recentFiles, addFiles, removeFile, clearFiles, removeRecent, clearRecent, reopenRecent],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return context;
}
