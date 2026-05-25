/**
 * useActivities.ts
 *
 * React Query hooks for the Activities domain.
 *
 * Exports:
 *   activityKeys       — structured query key factory
 *   useActivities      — fetch activities with optional entity filters
 *   useCreateActivity  — mutation to log a new activity
 *   useDeleteActivity  — mutation to remove an activity
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchActivities, createActivity, deleteActivity } from '@/api';
import { dashboardKeys } from './useDashboard';
import type { ActivityCreatePayload } from '@/types';

// ─── Query Key Factory ────────────────────────────────────────────────────────

export const activityKeys = {
  all:  () => ['activities'] as const,
  list: (filters?: object) => ['activities', 'list', filters] as const,
};

// ─── useActivities ────────────────────────────────────────────────────────────
//
// Fetches activities from GET /activities with optional filters.
//
// Usage:
//   const { data } = useActivities({ opportunityId: '3' });
//   const { data } = useActivities({ accountId: '1', type: 'note' });
//   const { data } = useActivities(); // global, no filter

export function useActivities(filters?: {
  accountId?: string;
  leadId?: string;
  opportunityId?: string;
  type?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: activityKeys.list(filters),
    queryFn: () => fetchActivities(filters),
    staleTime: 30_000,
  });
}

// ─── useCreateActivity ────────────────────────────────────────────────────────
//
// Mutation to POST a new activity. On success, invalidates:
//   1. All activity list caches (contextual + global)
//   2. Dashboard recent activity feed
//
// Usage:
//   const { mutate } = useCreateActivity();
//   mutate({ type: 'note', title: 'Called client', opportunityId: '3' });

export function useCreateActivity() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: ActivityCreatePayload) => createActivity(payload),
    onSuccess: () => {
      // Invalidate all activity lists (global + every contextual timeline)
      qc.invalidateQueries({ queryKey: activityKeys.all() });
      // Also refresh the dashboard recent activity feed
      qc.invalidateQueries({ queryKey: dashboardKeys.activities() });
      toast.success('Activity logged');
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Failed to log activity';
      toast.error(message);
    },
  });
}

// ─── useDeleteActivity ────────────────────────────────────────────────────────

export function useDeleteActivity() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteActivity(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: activityKeys.all() });
      qc.invalidateQueries({ queryKey: dashboardKeys.activities() });
      toast.success('Activity deleted');
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Failed to delete activity';
      toast.error(message);
    },
  });
}
