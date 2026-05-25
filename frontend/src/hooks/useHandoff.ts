/**
 * useHandoff.ts — React Query hooks for delivery handoff checklists.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchHandoffChecklist, updateHandoffChecklistItem } from '@/api/handoff';
import { dashboardKeys } from './useDashboard';
import type { OpportunityStage } from '@/types';

export const HANDOFF_STAGES: OpportunityStage[] = ['closed_won', 'delivery_handoff'];

export function isHandoffStage(stage: OpportunityStage): boolean {
  return HANDOFF_STAGES.includes(stage);
}

export const handoffKeys = {
  all: () => ['handoff'] as const,
  checklist: (opportunityId: string) =>
    ['handoff', 'checklist', opportunityId] as const,
};

export function useHandoffChecklist(opportunityId: string, stage?: OpportunityStage) {
  const enabled = !!opportunityId && (!!stage && isHandoffStage(stage));

  return useQuery({
    queryKey: handoffKeys.checklist(opportunityId),
    queryFn: () => fetchHandoffChecklist(opportunityId),
    enabled,
    staleTime: 30_000,
  });
}

export function useUpdateHandoffItem(opportunityId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, completed }: { itemId: string; completed: boolean }) =>
      updateHandoffChecklistItem(opportunityId, itemId, completed),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: handoffKeys.checklist(opportunityId) });
      qc.invalidateQueries({ queryKey: dashboardKeys.all() });
    },
  });
}
