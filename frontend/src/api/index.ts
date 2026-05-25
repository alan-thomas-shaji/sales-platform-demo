// ─── Re-export everything from a single entry point ──────────────────────────
//
// Consumers import from '@/api' — not from individual files.
// This keeps imports short and makes it easy to rename internals later.

export { apiClient } from './client';

// Named lead functions
export {
  fetchLeads,
  fetchLead,
  createLead,
  updateLeadStage,
  convertMqlToSql,
  convertLeadToOpportunity,
} from './leads';

// Named dashboard functions
export {
  fetchDashboardSummary,
  fetchRevenueChart,
  fetchRecentActivities,
  fetchOverdueDeliverables,
  fetchPendingHandoffs,
} from './dashboard';

export {
  fetchHandoffChecklist,
  updateHandoffChecklistItem,
} from './handoff';
export type { HandoffChecklistItem, HandoffChecklistResult } from './handoff';

// Domain API objects (for other modules that still use the object style)
export { accountsApi }     from './accounts';
export { opportunitiesApi } from './opportunities';
export * from './deliverables';
export { deliverablesApi }  from './deliverables';

// Activities
export {
  fetchActivities,
  createActivity,
  deleteActivity,
} from './activities';

