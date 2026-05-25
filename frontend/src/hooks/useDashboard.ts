/**
 * useDashboard.ts
 *
 * All React Query hooks for the Dashboard domain.
 *
 * Exports:
 *   - dashboardKeys        — structured query key factory
 *   - useDashboardSummary  — all 6 KPI metrics in one fetch
 *   - useRevenueChart      — time-series data for the chart widget
 *   - useRefreshDashboard  — manual cache invalidation helper
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchDashboardSummary,
  fetchRevenueChart,
  fetchRecentActivities,
  fetchOverdueDeliverables,
  fetchPendingHandoffs,
} from '@/api';
import type { DashboardSummary, RevenueDataPoint } from '@/types';

// ─── Query Key Factory ────────────────────────────────────────────────────────
//
// Dashboard keys are separated from the main queryKeys object so this file
// is self-contained — it can be moved, tested, or replaced without touching
// useQueries.ts.

export const dashboardKeys = {
  all:     ()              => ['dashboard']                          as const,
  summary: ()              => ['dashboard', 'summary']              as const,
  revenue: (period?: string) => ['dashboard', 'revenue', period]    as const,
  activities: ()           => ['dashboard', 'activities']           as const,
  overdue: ()              => ['dashboard', 'overdue']              as const,
  pendingHandoffs: ()      => ['dashboard', 'pending-handoffs']     as const,
};

// ─── useDashboardSummary ──────────────────────────────────────────────────────
//
// Fetches all KPI metrics the dashboard needs in one request:
//   mqlCount · sqlCount · openOpportunities · pipelineValue ·
//   closedWonValue · overdueDeliverables · winRate · avgDealSize ·
//   quotaAttainment · dealsWonMtd · revenueGrowthPct
//
// Cache behaviour:
//   staleTime: 60 s   — metrics don't change second-to-second; avoid
//                        hitting the server on every tab focus.
//   refetchInterval:  — omitted intentionally; let the user trigger
//                        a refresh explicitly via useRefreshDashboard.
//
// Usage:
//   const { data, isLoading, isError, error } = useDashboardSummary();
//   if (isLoading) return <Skeleton />;
//   if (isError)   return <ErrorState message={error.message} />;
//   return <KpiGrid summary={data} />;

export function useDashboardSummary() {
  return useQuery<DashboardSummary, Error>({
    queryKey: dashboardKeys.summary(),
    queryFn:  fetchDashboardSummary,
    staleTime: 60_000, // 60 seconds
  });
}

// ─── useRevenueChart ──────────────────────────────────────────────────────────
//
// Fetches time-series revenue vs target data for the selected period.
//
// Separated from useDashboardSummary because:
//   1. Chart data is heavier and only needed when the chart section is visible
//   2. The period parameter controls refetching independently
//   3. The chart can be suspended/lazy without blocking the KPI cards
//
// Changing `period` automatically re-fetches because it is part of the key.
//
// Usage:
//   const { data: points = [], isLoading } = useRevenueChart('quarter');

export function useRevenueChart(period?: 'month' | 'quarter' | 'year') {
  return useQuery<RevenueDataPoint[], Error>({
    queryKey: dashboardKeys.revenue(period),
    queryFn:  () => fetchRevenueChart({ period }),
    staleTime: 60_000,
  });
}

// ─── useRefreshDashboard ──────────────────────────────────────────────────────
//
// Manually invalidates all dashboard cache entries, forcing a re-fetch on
// the next render.  Attach to a "Refresh" button in the dashboard header.
//
// This is preferable to polling (refetchInterval) because:
//   - It is user-triggered, reducing unnecessary network traffic
//   - It gives the user clear feedback that a refresh happened
//
// Usage:
//   const refresh = useRefreshDashboard();
//   <button onClick={refresh}>Refresh</button>

export function useRefreshDashboard() {
  const qc = useQueryClient();

  return function refresh() {
    qc.invalidateQueries({ queryKey: dashboardKeys.all() });
  };
}

// ─── useRecentActivities ──────────────────────────────────────────────────────

export function useRecentActivities() {
  return useQuery({
    queryKey: dashboardKeys.activities(),
    queryFn: fetchRecentActivities,
    staleTime: 30_000,
  });
}

// ─── useOverdueDeliverables ───────────────────────────────────────────────────

export function useOverdueDeliverables() {
  return useQuery({
    queryKey: dashboardKeys.overdue(),
    queryFn: fetchOverdueDeliverables,
    staleTime: 60_000,
  });
}

export function usePendingHandoffs() {
  return useQuery({
    queryKey: dashboardKeys.pendingHandoffs(),
    queryFn: fetchPendingHandoffs,
    staleTime: 60_000,
  });
}
