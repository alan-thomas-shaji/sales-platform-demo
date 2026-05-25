import { get, patch, post } from './client';
import type {
  Lead,
  LeadListParams,
  UpdateLeadStagePayload,
  ConvertLeadPayload,
  Opportunity,
  LeadCreatePayload,
} from '@/types';

function transformLead(raw: any): Lead {
  const pipelineType = raw.pipeline_type === 'SQL' ? 'SQL' : 'MQL';
  const status = raw.stage as Lead['status'];

  let score = 45;
  if (pipelineType === 'SQL') {
    if (status === 'qualified') score = 90;
    else if (status === 'sales_accepted') score = 75;
    else if (status === 'contacted') score = 80;
    else score = 85;
  } else if (status === 'assigned_to_sales' || status === 'contacted') {
    score = 65;
  } else if (status === 'marketing_qualified' || status === 'new') {
    score = 55;
  }

  return {
    id: String(raw.id),
    firstName: raw.contact_first_name || '',
    lastName: raw.contact_last_name || '',
    email: raw.contact_email || '',
    phone: raw.contact_phone || undefined,
    company: raw.company_name || 'Unknown',
    jobTitle: raw.title || 'Unknown',
    pipelineType,
    status,
    source: raw.source,
    score,
    estimatedValue: raw.estimated_value,
    accountId: raw.account_id ? String(raw.account_id) : undefined,
    ownerName: raw.owner_name || 'Unassigned',
    createdAt: new Date(raw.created_at).toLocaleDateString(),
    updatedAt: new Date(raw.created_at).toLocaleDateString(),
  };
}

// ─── Endpoint constant ────────────────────────────────────────────────────────

const ENDPOINT = '/leads';

// ─── fetchLeads ───────────────────────────────────────────────────────────────
//
// Returns a paginated list of leads.  All params are optional — the caller
// decides what to filter on; the backend handles defaults.
//
// Example:
//   const { data, total } = await fetchLeads({ status: 'qualified', page: 2 });

export async function fetchLeads(
  params?: LeadListParams,
): Promise<Lead[]> {
  const { status, ...rest } = params ?? {};
  const data = await get<any[]>(ENDPOINT, {
    params: {
      ...rest,
      ...(status ? { stage: status } : {}),
    },
  });
  return data.map(transformLead);
}

// ─── fetchLead ────────────────────────────────────────────────────────────────
//
// Returns a single lead by ID.
//
// Throws if the lead is not found (404 → normalised Error via interceptor).
//
// Example:
//   const lead = await fetchLead('lead-uuid-123');

export async function fetchLead(id: string): Promise<Lead> {
  const data = await get<any>(`${ENDPOINT}/${id}`);
  return transformLead(data);
}

export async function createLead(payload: LeadCreatePayload): Promise<Lead> {
  const sourceMap: Record<string, string> = {
    inbound: 'website',
    outbound: 'cold_outreach',
    referral: 'referral',
    event: 'event',
    web: 'website',
  };
  const mappedSource = sourceMap[payload.source] || 'other';

  const data = await post<any>(ENDPOINT, {
    first_name: payload.firstName,
    last_name: payload.lastName,
    email: payload.email,
    company: payload.company,
    title: payload.title,
    source: mappedSource,
    estimated_value: payload.estimatedValue,
  });
  return transformLead(data);
}

// ─── updateLeadStage ──────────────────────────────────────────────────────────
//
// Moves a lead to a new status (stage).  Uses PATCH because only the status
// field is changing — a PUT would require sending the full lead payload.
//
// Returns the updated lead so the caller can optimistically update local state.
//
// Example:
//   const updated = await updateLeadStage('lead-uuid-123', 'qualified');

export async function updateLeadStage(
  id: string,
  status: UpdateLeadStagePayload['status'],
): Promise<Lead> {
  const payload = { stage: status };
  const data = await patch<any, any>(`${ENDPOINT}/${id}/stage`, payload);
  return transformLead(data);
}

export async function convertMqlToSql(id: string): Promise<Lead> {
  const data = await post<any>(`${ENDPOINT}/${id}/convert-to-sql`, {});
  return transformLead(data);
}

// ─── convertLeadToOpportunity ─────────────────────────────────────────────────
//
// Converts a qualified lead into an Opportunity.  The backend is responsible
// for:
//   1. Setting lead.status = 'qualified' (if not already)
//   2. Creating the Opportunity record linked to the lead
//   3. Optionally creating/linking the Account
//
// Returns the newly-created Opportunity so the caller can navigate to it.
//
// Example:
//   const opp = await convertLeadToOpportunity('lead-uuid-123', {
//     opportunityName: 'Acme - Enterprise License',
//     amount: 84000,
//     expectedCloseDate: '2026-09-30',
//   });

export async function convertLeadToOpportunity(
  leadId: string,
  payload: ConvertLeadPayload,
): Promise<Opportunity> {
  const data = await post<any, ConvertLeadPayload>(
    `${ENDPOINT}/${leadId}/convert-to-opportunity`,
    {
      opportunity_name: payload.opportunityName,
      value: payload.amount,
      expected_close_date: payload.expectedCloseDate,
    },
  );
  return {
    id: String(data.id),
    name: data.name,
    accountId: data.account_id ? String(data.account_id) : '',
    accountName: '',
    stage: data.stage,
    amount: data.value || 0,
    probability: 50,
    expectedCloseDate: data.expected_close_date || '',
    ownerId: data.owner_name || '',
    leadId: data.lead_id ? String(data.lead_id) : undefined,
    createdAt: data.created_at,
    updatedAt: data.created_at,
  };
}
