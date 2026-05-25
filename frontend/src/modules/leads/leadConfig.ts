import type { LeadPipelineType, LeadStatus } from '@/types';

export const PIPELINE_LABELS: Record<LeadPipelineType, string> = {
  MQL: 'MQL',
  SQL: 'SQL',
};

/** Human-readable labels for all backend lead stages. */
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  marketing_qualified: 'Marketing Qualified',
  assigned_to_sales: 'Assigned to Sales',
  sales_accepted: 'Sales Accepted',
  new: 'Marketing Qualified',
  contacted: 'Assigned to Sales',
  qualified: 'Qualified',
  converted: 'Converted',
  lost: 'Disqualified',
};

export const LEAD_STATUS_VARIANT: Record<
  LeadStatus,
  'info' | 'default' | 'success' | 'danger' | 'warning' | 'outline'
> = {
  marketing_qualified: 'info',
  assigned_to_sales: 'default',
  sales_accepted: 'warning',
  new: 'info',
  contacted: 'default',
  qualified: 'success',
  converted: 'success',
  lost: 'danger',
};

/** MQL stages eligible for “Convert to SQL”. */
export const MQL_CONVERTIBLE_STATUSES: LeadStatus[] = [
  'marketing_qualified',
  'assigned_to_sales',
  'new',
  'contacted',
];

/** Ordered SQL progression after MQL → SQL conversion. */
export const SQL_STAGE_FLOW: LeadStatus[] = [
  'sales_accepted',
  'contacted',
  'qualified',
];

export function isMqlConvertible(
  pipelineType: LeadPipelineType,
  status: LeadStatus,
): boolean {
  return pipelineType === 'MQL' && MQL_CONVERTIBLE_STATUSES.includes(status);
}

export function canCreateOpportunity(
  pipelineType: LeadPipelineType,
  status: LeadStatus,
): boolean {
  return pipelineType === 'SQL' && status === 'qualified';
}

export function nextSqlStage(current: LeadStatus): LeadStatus | null {
  const idx = SQL_STAGE_FLOW.indexOf(current);
  if (idx < 0 || idx >= SQL_STAGE_FLOW.length - 1) return null;
  return SQL_STAGE_FLOW[idx + 1];
}
