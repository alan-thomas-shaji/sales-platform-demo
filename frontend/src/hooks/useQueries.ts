/**
 * useQueries.ts
 *
 * Central re-export hub for all React Query hooks.
 *
 * Domain hooks live in their own focused files:
 *   src/hooks/useLeads.ts     — leads list, detail, stage update, convert
 *   src/hooks/useDashboard.ts — summary KPIs, revenue chart, manual refresh
 *
 * Hooks for other domains (accounts, opportunities, deliverables) remain here
 * until they grow large enough to warrant their own files.
 *
 * Anything that already imports from '@/hooks/useQueries' continues to work
 * unchanged — the named exports are identical.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  accountsApi,
  opportunitiesApi,
  deliverablesApi,
} from '@/api';
import { dashboardKeys } from './useDashboard';
import { handoffKeys } from './useHandoff';
import type { Account, Opportunity, Deliverable, OpportunityStage } from '@/types';

// ─── Re-export domain hook files ─────────────────────────────────────────────

export {
  leadsKeys,
  useLeads,
  useLead,
  useUpdateLeadStage,
  useConvertMqlToSql,
  useConvertLead,
  prefetchLead,
} from './useLeads';

export {
  dashboardKeys,
  useDashboardSummary,
  useRevenueChart,
  useRefreshDashboard,
} from './useDashboard';

// ─── Shared query key factory (non-domain keys) ───────────────────────────────
//
// Only the keys for domains that don't yet have their own hook file.
// Import `leadsKeys` / `dashboardKeys` directly from their files if you
// need those — they are not duplicated here.

export const queryKeys = {
  accounts: {
    lists:  ()           => ['accounts', 'list']              as const,
    list:   (p?: object) => ['accounts', 'list', p]           as const,
    detail: (id: string) => ['accounts', 'detail', id]        as const,
  },
  opportunities: {
    lists:  ()           => ['opportunities', 'list']         as const,
    list:   (p?: object) => ['opportunities', 'list', p]      as const,
    pipeline: ()         => ['opportunities', 'pipeline']     as const,
    detail: (id: string) => ['opportunities', 'detail', id]   as const,
  },
  deliverables: {
    lists:  ()           => ['deliverables', 'list']          as const,
    list:   (p?: object) => ['deliverables', 'list', p]       as const,
    detail: (id: string) => ['deliverables', 'detail', id]    as const,
  },
} as const;

// ─── Accounts ─────────────────────────────────────────────────────────────────

export function useAccounts(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: queryKeys.accounts.list(params),
    queryFn:  () => accountsApi.list(params),
  });
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: queryKeys.accounts.detail(id),
    queryFn:  () => accountsApi.get(id),
    enabled:  !!id,
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Account>) =>
      accountsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.accounts.lists() });
    },
  });
}

// ─── Opportunities ────────────────────────────────────────────────────────────

export function useOpportunities(params?: {
  page?: number;
  stage?: string;
  accountId?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: queryKeys.opportunities.list(params),
    queryFn:  () => opportunitiesApi.list(params),
  });
}

export function usePipeline() {
  return useQuery({
    queryKey: queryKeys.opportunities.pipeline(),
    queryFn: () => opportunitiesApi.pipeline(),
    staleTime: 60_000,
  });
}

export function useOpportunity(id: string) {
  return useQuery({
    queryKey: queryKeys.opportunities.detail(id),
    queryFn:  () => opportunitiesApi.get(id),
    enabled:  !!id,
  });
}

export function useUpdateOpportunity() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Opportunity> }) =>
      opportunitiesApi.update(id, payload),

    onMutate: async ({ id, payload }) => {
      if (!payload.stage) return {};

      const stage = payload.stage;
      await qc.cancelQueries({ queryKey: queryKeys.opportunities.lists() });
      await qc.cancelQueries({ queryKey: queryKeys.opportunities.detail(id) });

      const previousDetail = qc.getQueryData<Opportunity>(
        queryKeys.opportunities.detail(id),
      );
      const previousLists = qc.getQueriesData<Opportunity[]>({
        queryKey: queryKeys.opportunities.lists(),
      });

      if (previousDetail) {
        qc.setQueryData<Opportunity>(queryKeys.opportunities.detail(id), {
          ...previousDetail,
          stage,
        });
      }

      qc.setQueriesData<Opportunity[]>(
        { queryKey: queryKeys.opportunities.lists() },
        (list) => {
          if (!list) return list;
          return list.map((opp) =>
            opp.id === id ? { ...opp, stage } : opp,
          );
        },
      );

      return { previousDetail, previousLists, stage };
    },

    onError: (error, { id }, context) => {
      if (!context) return;

      if (context.previousDetail) {
        qc.setQueryData(queryKeys.opportunities.detail(id), context.previousDetail);
      }
      for (const [queryKey, data] of context.previousLists) {
        qc.setQueryData(queryKey, data);
      }

      const message =
        error instanceof Error ? error.message : 'Failed to update opportunity stage';
      toast.error(message);
    },

    onSuccess: (result, { id, payload }) => {
      if (result) {
        qc.setQueryData(queryKeys.opportunities.detail(id), result);
        qc.setQueriesData<Opportunity[]>(
          { queryKey: queryKeys.opportunities.lists() },
          (list) => {
            if (!list) return list;
            return list.map((opp) => (opp.id === id ? result : opp));
          },
        );
      }
      if (payload.stage === 'closed_won' || payload.stage === 'delivery_handoff') {
        qc.invalidateQueries({ queryKey: handoffKeys.checklist(id) });
      }
    },

    onSettled: (_result, _error, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.opportunities.lists() });
      qc.invalidateQueries({ queryKey: queryKeys.opportunities.pipeline() });
      qc.invalidateQueries({ queryKey: queryKeys.opportunities.detail(id) });
      qc.invalidateQueries({ queryKey: dashboardKeys.all() });
    },
  });
}

/** Persist a kanban stage move (skips API when stage unchanged). */
export function useUpdateOpportunityStage() {
  const mutation = useUpdateOpportunity();

  return {
    ...mutation,
    moveToStage: (id: string, fromStage: OpportunityStage, toStage: OpportunityStage) => {
      if (fromStage === toStage) return;
      mutation.mutate({ id, payload: { stage: toStage } });
    },
  };
}

// ─── Deliverables ─────────────────────────────────────────────────────────────

export function useDeliverables(params?: {
  page?: number;
  status?: string;
  opportunityId?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: queryKeys.deliverables.list(params),
    queryFn: () => deliverablesApi.list(params),
  });
}

export function useDeliverableStats() {
  return useQuery({
    queryKey: ['deliverables', 'stats'],
    queryFn: () => deliverablesApi.getStats(),
  });
}

export function useDeliverable(id: string) {
  return useQuery({
    queryKey: queryKeys.deliverables.detail(id),
    queryFn: () => deliverablesApi.get(id),
    enabled: !!id,
  });
}

export function useCreateDeliverable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof deliverablesApi.create>[0]) => deliverablesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.deliverables.lists() });
      qc.invalidateQueries({ queryKey: ['deliverables', 'stats'] });
    },
  });
}

export function useUpdateDeliverable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof deliverablesApi.update>[1] }) => deliverablesApi.update(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.deliverables.lists() });
      qc.invalidateQueries({ queryKey: queryKeys.deliverables.detail(id) });
      qc.invalidateQueries({ queryKey: ['deliverables', 'stats'] });
    },
  });
}

// ─── Pipeline (Placeholder/Legacy) ────────────────────────────────────────────

