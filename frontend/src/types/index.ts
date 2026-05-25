// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ─── API Error ────────────────────────────────────────────────────────────────

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, string[]>;
}

// ─── User / Auth ──────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: 'admin' | 'sales_rep' | 'manager';
}

// ─── Account ──────────────────────────────────────────────────────────────────

export type AccountStatus = 'active' | 'churned' | 'prospect' | 'at_risk';

export interface Account {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  companySize?: string;
  status: AccountStatus;
  arr: number;
  healthScore?: number;
  renewalDate?: string;
  ownerName?: string;
  openOppsCount: number;
  contactsCount: number;
  createdAt: string;
}

// ─── Lead ─────────────────────────────────────────────────────────────────────

export type LeadPipelineType = 'MQL' | 'SQL';

export type LeadStatus =
  | 'marketing_qualified'
  | 'assigned_to_sales'
  | 'sales_accepted'
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'converted'
  | 'lost';

export type LeadSource = 'inbound' | 'outbound' | 'referral' | 'event' | 'web';

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  pipelineType: LeadPipelineType;
  status: LeadStatus;
  source: LeadSource;
  score?: number;
  estimatedValue?: number;
  accountId?: string;
  ownerName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadCreatePayload {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  title: string;
  source: LeadSource;
  estimatedValue?: number;
}

/** Query params accepted by the leads list endpoint */
export interface LeadListParams {
  page?: number;
  pageSize?: number;
  status?: LeadStatus;
  source?: LeadSource;
  search?: string;
  ownerId?: string;
}

/** Body for PATCH /leads/:id/stage */
export interface UpdateLeadStagePayload {
  status: LeadStatus;
}

/** Body for POST /leads/:id/convert */
export interface ConvertLeadPayload {
  opportunityName: string;
  amount?: number;
  expectedCloseDate?: string;
}

// ─── Opportunity ──────────────────────────────────────────────────────────────

export type OpportunityStage =
  | 'qualified_opportunity'
  | 'discovery'
  | 'solutioning'
  | 'proposal_drafting'
  | 'proposal_sent'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost'
  | 'delivery_handoff';

export interface Opportunity {
  id: string;
  name: string;
  accountId: string;
  accountName: string;
  stage: OpportunityStage;
  amount: number;
  probability: number;
  expectedCloseDate: string;
  ownerId: string;
  leadId?: string;   // set when created via lead conversion
  createdAt: string;
  updatedAt: string;
}

export interface HandoffChecklistItem {
  id: string;
  opportunityId: string;
  title: string;
  completed: boolean;
}

export interface PendingHandoffItem {
  id: string;
  title: string;
  opportunityId: string;
  opportunityName: string;
  accountName: string;
}

// ─── Deliverable ──────────────────────────────────────────────────────────────

export type DeliverableStatus = 
  | 'not_started' 
  | 'in_progress' 
  | 'internal_review' 
  | 'sent_to_client' 
  | 'approved' 
  | 'completed';

export type DeliverableType = 
  | 'proposal' 
  | 'sow' 
  | 'estimate' 
  | 'technical_assessment' 
  | 'demo'
  | 'implementation_plan'
  | 'other';

export type DeliverablePriority = 'low' | 'medium' | 'high' | 'critical';

export interface Deliverable {
  id: string;
  title: string;
  description?: string;
  notes?: string;
  type: DeliverableType;
  status: DeliverableStatus;
  priority: DeliverablePriority;
  opportunityId?: string;
  opportunityName?: string;
  ownerName?: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardSummary {
  mqlCount: number;
  sqlCount: number;
  openOpportunities: number;
  pipelineValue: number;
  closedWonCount: number;
  overdueDeliverables: number;
  pendingHandoffs?: number;
  winRate: number;            // 0–100
  avgDealSize: number;
  quotaAttainment: number;    // 0–100
  dealsWonMtd: number;
  revenueGrowthPct: number;   // delta vs prior period
}

export interface RevenueDataPoint {
  month: string;
  revenue: number;
  target: number;
}

/**
 * @deprecated Use DashboardSummary instead.
 * Kept for backwards-compat with existing hooks.
 */
export interface DashboardMetrics {
  totalRevenue: number;
  openOpportunities: number;
  conversionRate: number;
  activeAccounts: number;
  revenueGrowth: number;
  dealsWonThisMonth: number;
}

// ─── Integration ──────────────────────────────────────────────────────────────

export type IntegrationStatus = 'connected' | 'disconnected' | 'error';

export interface Integration {
  id: string;
  name: string;
  provider: string;
  status: IntegrationStatus;
  lastSyncAt?: string;
  logoUrl?: string;
}

// ─── Activity ─────────────────────────────────────────────────────────────────

export type ActivityType = 'email' | 'meeting' | 'call' | 'note' | 'task' | 'proposal_sent';

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description?: string;
  accountId?: string;
  accountName?: string;
  leadId?: string;
  leadName?: string;
  opportunityId?: string;
  opportunityName?: string;
  createdAt: string;
}

export interface ActivityCreatePayload {
  type: ActivityType;
  title: string;
  description?: string;
  accountId?: string;
  leadId?: string;
  opportunityId?: string;
}

