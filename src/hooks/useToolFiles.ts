import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { SvgFile } from '@/types';
import { usePlan } from '@/contexts/PlanContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { pluralize } from '@/utils/format';
import { useSvgIntake } from './useSvgIntake';

export interface ToolFilesApi {
  /** Files currently open in the tool (valid and invalid). */
  files: SvgFile[];
  validFiles: SvgFile[];
  activeId: string | null;
  activeFile: SvgFile | null;
  selectFile: (id: string) => void;
  /** Read files from the OS, validate them, and open them in this tool. */
  addFiles: (incoming: File[] | FileList) => Promise<void>;
  /** Open files that already exist in the workspace / recent list. */
  addExisting: (picked: SvgFile[]) => void;
  removeFile: (id: string) => void;
  clear: () => void;
  isReading: boolean;
  canAddMore: boolean;
  batchLimit: number;
}

/**
 * Shared state for the file list in each tool. Files live in the workspace
 * context; tools only track which workspace files they currently have open.
 * Files handed over from the dashboard via router state are opened once.
 */
export function useToolFiles(): ToolFilesApi {
  const { limits, plan } = usePlan();
  const { files: library } = useWorkspace();
  const toast = useToast();
  const intake = useSvgIntake();
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const libraryRef = useRef(library);
  libraryRef.current = library;
  const processedState = useRef<unknown>(null);

  const files = useMemo(
    () =>
      selectedIds
        .map((id) => library.find((file) => file.id === id))
        .filter((file): file is SvgFile => Boolean(file)),
    [selectedIds, library],
  );
  const validFiles = useMemo(() => files.filter((file) => !file.error), [files]);

  const activeId =
    selectedId && files.some((file) => file.id === selectedId)
      ? selectedId
      : (files[0]?.id ?? null);
  const activeFile = files.find((file) => file.id === activeId) ?? null;

  // Open files handed over from the dashboard ("Open in …").
  useEffect(() => {
    const state = location.state as { fileIds?: unknown } | null;
    if (!state || typeof state !== 'object' || !Array.isArray(state.fileIds)) return;
    if (processedState.current === state) return;
    processedState.current = state;

    const incomingIds = Array.from(
      new Set(state.fileIds.filter((id): id is string => typeof id === 'string')),
    );
    const existing = incomingIds
      .map((id) => libraryRef.current.find((file) => file.id === id))
      .filter((file): file is SvgFile => Boolean(file));

    if (existing.length > 0) {
      let slots = limits.batchSize;
      const allowed: SvgFile[] = [];
      let skipped = 0;
      for (const file of existing) {
        if (file.error) {
          allowed.push(file);
        } else if (slots > 0) {
          allowed.push(file);
          slots -= 1;
        } else {
          skipped += 1;
        }
      }
      setSelectedIds(allowed.map((file) => file.id));
      setSelectedId(allowed[0]?.id ?? null);
      if (skipped > 0) {
        toast.warning(
          `${pluralize(skipped, 'file')} not opened — the ${plan.name} plan supports up to ${limits.batchSize} files per batch.`,
        );
      }
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, limits.batchSize, navigate, plan.name, toast]);

  const addFiles = useCallback(
    async (incoming: File[] | FileList) => {
      const list = Array.from(incoming);
      if (list.length === 0 || isReading) return;
      setIsReading(true);
      try {
        const added = await intake(list, files.filter((file) => !file.error).length);
        if (added.length > 0) {
          setSelectedIds((previous) => {
            const next = [...previous];
            for (const file of added) {
              if (!next.includes(file.id)) next.push(file.id);
            }
            return next;
          });
          setSelectedId((previous) => previous ?? added[0]?.id ?? null);
        }
      } finally {
        setIsReading(false);
      }
    },
    [files, intake, isReading],
  );

  const addExisting = useCallback(
    (picked: SvgFile[]) => {
      const validPicked = picked.filter((file) => !file.error);
      const fresh = validPicked.filter((file) => !selectedIds.includes(file.id));
      if (fresh.length === 0) {
        if (validPicked.length > 0) toast.info('Those files are already open in this tool.');
        return;
      }
      const remaining = Math.max(0, limits.batchSize - validFiles.length);
      const allowed = fresh.slice(0, remaining);
      const skipped = fresh.length - allowed.length;
      if (allowed.length === 0) {
        toast.warning(
          `Batch limit reached. The ${plan.name} plan processes up to ${limits.batchSize} files per batch. Remove a file first or upgrade for larger batches.`,
        );
        return;
      }
      if (skipped > 0) {
        toast.warning(
          `${pluralize(skipped, 'file')} skipped — the ${plan.name} plan allows ${limits.batchSize} per batch.`,
        );
      }
      setSelectedIds((previous) => [...previous, ...allowed.map((file) => file.id)]);
      setSelectedId((previous) => previous ?? allowed[0]?.id ?? null);
    },
    [limits.batchSize, plan.name, selectedIds, toast, validFiles.length],
  );

  const removeFile = useCallback((id: string) => {
    setSelectedIds((previous) => previous.filter((item) => item !== id));
    setSelectedId((previous) => (previous === id ? null : previous));
  }, []);

  const clear = useCallback(() => {
    setSelectedIds([]);
    setSelectedId(null);
  }, []);

  const selectFile = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  return {
    files,
    validFiles,
    activeId,
    activeFile,
    selectFile,
    addFiles,
    addExisting,
    removeFile,
    clear,
    isReading,
    canAddMore: validFiles.length < limits.batchSize,
    batchLimit: limits.batchSize,
  };
}
