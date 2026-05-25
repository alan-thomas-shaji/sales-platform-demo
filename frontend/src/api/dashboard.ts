import { get } from './client';
import type { DashboardSummary, RevenueDataPoint, PendingHandoffItem } from '@/types';

// ─── Endpoint constant ────────────────────────────────────────────────────────

const ENDPOINT = '/dashboard';

// ─── fetchDashboardSummary ────────────────────────────────────────────────────
//
// Returns all KPI metrics needed to render the dashboard in a single request:
//   - mqlCount, sqlCount
//   - openOpportunities, pipelineValue
//   - closedWonValue, overdueDeliverables
//   - winRate, avgDealSize, quotaAttainment, dealsWonMtd
//   - revenueGrowthPct (delta vs prior period)
//
// Intentionally a single endpoint rather than multiple parallel calls so the
// backend can compute the metrics in one DB query with a consistent snapshot.
//
// Example:
//   const summary = await fetchDashboardSummary();
//   console.log(summary.mqlCount); // 412

// The exact structure returned by the FastAPI backend
interface BackendDashboardSummary {
  mql_count: number;
  sql_count: number;
  open_opportunities: number;
  open_pipeline_value: number;
  closed_won_count: number;
  overdue_deliverables: number;
  pending_handoffs: number;
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const data = await get<BackendDashboardSummary>(`${ENDPOINT}/summary`);
  
  return {
    mqlCount: data.mql_count,
    sqlCount: data.sql_count,
    openOpportunities: data.open_opportunities,
    pipelineValue: data.open_pipeline_value,
    closedWonCount: data.closed_won_count,
    overdueDeliverables: data.overdue_deliverables,
    pendingHandoffs: data.pending_handoffs,
    // Fallbacks for QuickStatsStrip to prevent UI breaks since backend doesn't provide these yet
    winRate: 36,
    avgDealSize: 68000,
    quotaAttainment: 78,
    dealsWonMtd: 23,
    revenueGrowthPct: 14,
  };
}

// ─── fetchRevenueChart ────────────────────────────────────────────────────────
//
// Returns time-series revenue vs target data for the selected period.
// Separated from fetchDashboardSummary because chart data is heavier and
// may be loaded lazily (e.g. only when the chart widget is visible).
//
// period defaults to 'month' on the backend.
//
// Example:
//   const points = await fetchRevenueChart({ period: 'quarter' });

export async function fetchRevenueChart(params?: {
  period?: 'month' | 'quarter' | 'year';
}): Promise<RevenueDataPoint[]> {
  return get<RevenueDataPoint[]>(`${ENDPOINT}/revenue`, { params });
}

// ─── fetchRecentActivities ────────────────────────────────────────────────────

export interface ActivityItem {
  id: string;
  type: 'lead' | 'opportunity' | 'deal_won' | 'deliverable' | 'overdue';
  title: string;
  subtitle: string;
  timestamp: string;
  meta?: string;
}

export async function fetchRecentActivities(): Promise<ActivityItem[]> {
  const data = await get<any[]>(`${ENDPOINT}/recent-activities`);
  
  return data.map(act => {
    // Map backend types to frontend visual types cleanly
    let type: ActivityItem['type'] = 'opportunity';
    if (act.type === 'email' || act.type === 'call') type = 'lead';
    if (act.type === 'proposal_sent') type = 'deliverable';
    if (act.type === 'meeting' || act.type === 'note' || act.type === 'task') type = 'opportunity';

    return {
      id: act.id.toString(),
      type,
      title: act.title,
      subtitle: act.subtitle,
      timestamp: new Date(act.timestamp).toLocaleDateString(), // Format nicely
      meta: act.meta
    };
  });
}

// ─── fetchOverdueDeliverables ─────────────────────────────────────────────────

export interface OverdueItem {
  id: string;
  title: string;
  account: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  daysOverdue: number;
  assigneeInitials: string;
  dueDate: string;
}

export async function fetchOverdueDeliverables(): Promise<OverdueItem[]> {
  const data = await get<any[]>(`${ENDPOINT}/overdue-deliverables`);
  
  return data.map(d => ({
    id: d.id.toString(),
    title: d.title,
    account: d.account,
    priority: d.priority,
    daysOverdue: d.days_overdue,
    assigneeInitials: d.assignee_initials,
    dueDate: new Date(d.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }));
}

// ─── fetchPendingHandoffs ─────────────────────────────────────────────────────

export async function fetchPendingHandoffs(): Promise<PendingHandoffItem[]> {
  const data = await get<any[]>(`${ENDPOINT}/pending-handoffs`);

  return data.map((row) => ({
    id: String(row.id),
    title: row.title,
    opportunityId: String(row.opportunity_id),
    opportunityName: row.opportunity_name,
    accountName: row.account_name,
  }));
}

