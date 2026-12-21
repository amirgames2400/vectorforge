import { useCallback } from 'react';
import type { SvgFile } from '@/types';
import { usePlan } from '@/contexts/PlanContext';
import { useToast } from '@/contexts/ToastContext';
import { MAX_WORKSPACE_FILES, useWorkspace } from '@/contexts/WorkspaceContext';
import { readSvgFiles } from '@/services/file/validation';
import { pluralize } from '@/utils/format';

/**
 * Shared upload pipeline: validates files, enforces the plan's batch and size
 * limits, adds accepted files to the workspace, and reports clear feedback.
 * Returns the workspace files (including invalid ones) that should be selected.
 */
export function useSvgIntake(): (
  incoming: File[] | FileList,
  currentValidCount: number,
  /** Override the plan batch limit, e.g. Infinity on the workspace dashboard. */
  batchLimitOverride?: number,
) => Promise<SvgFile[]> {
  const { limits, plan } = usePlan();
  const { addFiles } = useWorkspace();
  const toast = useToast();

  return useCallback(
    async (
      incoming: File[] | FileList,
      currentValidCount: number,
      batchLimitOverride?: number,
    ): Promise<SvgFile[]> => {
      const list = Array.from(incoming);
      if (list.length === 0) return [];

      const batchLimit = batchLimitOverride ?? limits.batchSize;
      const read = await readSvgFiles(list, limits.maxFileBytes);
      const valid = read.filter((item) => !item.error);
      const invalid = read.filter((item) => item.error);

      const remaining = Math.max(0, batchLimit - currentValidCount);
      const allowedValid = valid.slice(0, remaining);
      const skipped = valid.length - allowedValid.length;

      const { added, reused, rejected } = addFiles([...allowedValid, ...invalid]);
      const result = [...added, ...reused];

      if (result.length === 0) {
        if (skipped > 0) {
          toast.warning(
            `Batch limit reached. The ${plan.name} plan processes up to ${limits.batchSize} files per batch. Remove a file first or upgrade for larger batches.`,
          );
        } else if (rejected > 0) {
          toast.error(
            `Workspace is full (${MAX_WORKSPACE_FILES} files). Remove files from the workspace dashboard and try again.`,
          );
        }
        return [];
      }

      const parts: string[] = [];
      const addedValid = added.filter((file) => !file.error).length;
      const addedInvalid = added.filter((file) => file.error).length;
      if (addedValid > 0) parts.push(`${pluralize(addedValid, 'file')} added.`);
      if (addedInvalid > 0) {
        parts.push(
          `${pluralize(addedInvalid, 'file')} could not be validated. Check the file list for details.`,
        );
      }
      if (reused.length > 0) {
        parts.push(`${pluralize(reused.length, 'file')} already in the workspace.`);
      }
      if (skipped > 0) {
        parts.push(
          `${pluralize(skipped, 'file')} skipped — the ${plan.name} plan allows ${limits.batchSize} per batch.`,
        );
      }
      if (rejected > 0) {
        parts.push(
          `${pluralize(rejected, 'file')} not added — the workspace limit is ${MAX_WORKSPACE_FILES} files.`,
        );
      }

      const tone = addedInvalid > 0 || skipped > 0 || rejected > 0 ? 'warning' : 'success';
      toast.toast({ tone, message: parts.join(' ') });
      return result;
    },
    [addFiles, limits, plan.name, toast],
  );
}
