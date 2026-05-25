/**
 * useLeads.ts
 *
 * All React Query hooks for the Leads domain.
 *
 * Exports:
 *   - leadsKeys          — structured query key factory
 *   - useLeads           — paginated / filtered list
 *   - useLead            — single record by ID
 *   - useUpdateLeadStage — mutation with optimistic update
 *   - useConvertLead     — mutation: lead → opportunity
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  fetchLeads,
  fetchLead,
  updateLeadStage,
  convertMqlToSql,
  convertLeadToOpportunity,
  createLead,
} from '@/api';
import { dashboardKeys } from './useDashboard';
import type {
  Lead,
  LeadListParams,
  LeadStatus,
  LeadPipelineType,
  ConvertLeadPayload,
  LeadCreatePayload,
} from '@/types';

// ─── Query Key Factory ────────────────────────────────────────────────────────
//
// Typed key factory following the TanStack recommended pattern.
// Keys are kept in one place so invalidation never drifts from fetching.
//
//   leadsKeys.all()           → ['leads']
//   leadsKeys.lists()         → ['leads', 'list']
//   leadsKeys.list(params)    → ['leads', 'list', { ...params }]
//   leadsKeys.detail(id)      → ['leads', 'detail', id]

export const leadsKeys = {
  all:    ()              => ['leads']                    as const,
  lists:  ()              => ['leads', 'list']            as const,
  list:   (p?: object)   => ['leads', 'list', p]          as const,
  detail: (id: string)   => ['leads', 'detail', id]       as const,
};

// ─── useLeads ─────────────────────────────────────────────────────────────────
//
// Fetches a paginated, filterable list of leads.
//
// The `params` object is included in the query key so React Query
// automatically re-fetches when any filter value changes — no manual
// effect needed in the component.
//
// Usage:
//   const { data, isLoading, error } = useLeads({ status: 'qualified', page: 1 });

export function useLeads(params?: LeadListParams) {
  return useQuery({
    queryKey: leadsKeys.list(params),
    queryFn:  () => fetchLeads(params),
  });
}

// ─── useLead ──────────────────────────────────────────────────────────────────
//
// Fetches a single lead by ID.
//
// `enabled: !!id` prevents the query firing when id is an empty string,
// which avoids a stale 400/404 during initial renders or navigation.
//
// Usage:
//   const { data: lead, isLoading } = useLead(leadId);

export function useLead(id: string) {
  return useQuery({
    queryKey: leadsKeys.detail(id),
    queryFn:  () => fetchLead(id),
    enabled:  !!id,
  });
}

// ─── useUpdateLeadStage ───────────────────────────────────────────────────────
//
// Moves a lead to a new status stage (new → contacted → qualified → …).
//
// Optimistic update strategy:
//   1. onMutate  — snapshot the current cache, then write the new status
//                  directly into the detail cache and all list pages
//   2. onError   — roll the cache back to the snapshot
//   3. onSettled — always re-fetch the detail record to sync server truth
//
// This makes stage transitions feel instant in the UI while the PATCH
// is in flight, with a safe rollback if the server rejects it.
//
// Usage:
//   const { mutate, isPending } = useUpdateLeadStage();
//   mutate({ id: lead.id, status: 'qualified' });

export function useUpdateLeadStage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) =>
      updateLeadStage(id, status),

    // ── Optimistic update ──────────────────────────────────────────────────

    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: leadsKeys.detail(id) });
      await qc.cancelQueries({ queryKey: leadsKeys.lists() });

      const previousDetail = qc.getQueryData<Lead>(leadsKeys.detail(id));
      const previousLists = qc.getQueriesData<Lead[]>({
        queryKey: leadsKeys.lists(),
      });

      const patchLead = (lead: Lead): Lead => {
        if (lead.id !== id) return lead;
        const pipelineType: LeadPipelineType =
          status === 'sales_accepted' ? 'SQL' : lead.pipelineType;
        return { ...lead, status, pipelineType };
      };

      if (previousDetail) {
        qc.setQueryData<Lead>(leadsKeys.detail(id), patchLead(previousDetail));
      }

      qc.setQueriesData<Lead[]>(
        { queryKey: leadsKeys.lists() },
        (page) => page?.map(patchLead),
      );

      return { previousDetail, previousLists };
    },

    onSuccess: () => {
      toast.success('Lead stage updated');
    },

    onError: (error, { id }, context) => {
      if (!context) return;

      if (context.previousDetail) {
        qc.setQueryData<Lead>(leadsKeys.detail(id), context.previousDetail);
      }
      for (const [queryKey, data] of context.previousLists) {
        qc.setQueryData(queryKey, data);
      }

      const message =
        error instanceof Error ? error.message : 'Failed to update lead stage';
      toast.error(message);
    },

    onSettled: (_lead, _error, { id }) => {
      qc.invalidateQueries({ queryKey: leadsKeys.detail(id) });
      qc.invalidateQueries({ queryKey: leadsKeys.lists() });
      qc.invalidateQueries({ queryKey: dashboardKeys.all() });
    },
  });
}

export function useConvertMqlToSql() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => convertMqlToSql(id),

    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: leadsKeys.detail(id) });
      await qc.cancelQueries({ queryKey: leadsKeys.lists() });

      const previousDetail = qc.getQueryData<Lead>(leadsKeys.detail(id));
      const previousLists = qc.getQueriesData<Lead[]>({
        queryKey: leadsKeys.lists(),
      });

      const toSql = (lead: Lead): Lead =>
        lead.id === id
          ? { ...lead, pipelineType: 'SQL', status: 'sales_accepted', score: 75 }
          : lead;

      if (previousDetail) {
        qc.setQueryData<Lead>(leadsKeys.detail(id), toSql(previousDetail));
      }
      qc.setQueriesData<Lead[]>(
        { queryKey: leadsKeys.lists() },
        (page) => page?.map(toSql),
      );

      return { previousDetail, previousLists };
    },

    onSuccess: (lead) => {
      qc.setQueryData(leadsKeys.detail(lead.id), lead);
      toast.success('Lead converted to SQL pipeline');
    },

    onError: (error, id, context) => {
      if (context?.previousDetail) {
        qc.setQueryData(leadsKeys.detail(id), context.previousDetail);
      }
      for (const [queryKey, data] of context?.previousLists ?? []) {
        qc.setQueryData(queryKey, data);
      }
      const message =
        error instanceof Error ? error.message : 'Failed to convert lead to SQL';
      toast.error(message);
    },

    onSettled: (_lead, _error, id) => {
      qc.invalidateQueries({ queryKey: leadsKeys.detail(id) });
      qc.invalidateQueries({ queryKey: leadsKeys.lists() });
      qc.invalidateQueries({ queryKey: dashboardKeys.all() });
    },
  });
}

// ─── useConvertLead ───────────────────────────────────────────────────────────
//
// Converts a qualified lead into an Opportunity.
//
// No optimistic update here — the server creates a new Opportunity record
// and the response shape differs from a Lead, so there is nothing useful to
// write into the cache before the round-trip completes.
//
// After success:
//   - Lead lists/detail are invalidated (the lead's status changes server-side)
//   - The opportunities list is invalidated so the new deal appears immediately
//
// The returned Opportunity from onSuccess can be used by the component to
// navigate straight to the new deal (pass a callback via options).
//
// Usage:
//   const { mutate, isPending } = useConvertLead();
//   mutate(
//     { leadId: lead.id, payload: { opportunityName: 'Acme - Enterprise' } },
//     { onSuccess: (opp) => navigate(`/opportunities/${opp.id}`) },
//   );

export function useConvertLead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      leadId,
      payload,
    }: {
      leadId: string;
      payload: ConvertLeadPayload;
    }) => convertLeadToOpportunity(leadId, payload),

    onSuccess: (_opportunity, { leadId }) => {
      toast.success('Opportunity created from lead');
      qc.invalidateQueries({ queryKey: leadsKeys.lists() });
      qc.invalidateQueries({ queryKey: leadsKeys.detail(leadId) });
      qc.invalidateQueries({ queryKey: ['opportunities', 'list'] });
      qc.invalidateQueries({ queryKey: dashboardKeys.all() });
    },

    onError: (error) => {
      const message =
        error instanceof Error ? error.message : 'Failed to create opportunity';
      toast.error(message);
    },
  });
}
export function useCreateLead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: LeadCreatePayload) => createLead(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: leadsKeys.lists() });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// ─── Helpers (for use inside other hooks or tests) ────────────────────────────

/**
 * Prefetches a single lead into the cache.
 * Call this on hover/focus of a lead row to make navigation feel instant.
 *
 * Usage (in a list component):
 *   onMouseEnter={() => prefetchLead(qc, lead.id)}
 */
export function prefetchLead(qc: QueryClient, id: string) {
  return qc.prefetchQuery({
    queryKey: leadsKeys.detail(id),
    queryFn:  () => fetchLead(id),
    staleTime: 30_000, // don't re-fetch if data is less than 30s old
  });
}
