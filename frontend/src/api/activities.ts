/**
 * api/activities.ts
 *
 * API client functions for the Activities resource.
 *
 * Endpoints:
 *   GET    /activities            — list with optional filters
 *   POST   /activities            — create a new activity
 *   DELETE /activities/{id}       — delete an activity
 */

import { get, post, del } from './client';
import type { Activity, ActivityCreatePayload } from '@/types';

// ─── Backend response shape (snake_case) ──────────────────────────────────────

interface BackendActivity {
  id: number;
  type: string;
  title: string;
  description: string | null;
  account_id: number | null;
  lead_id: number | null;
  opportunity_id: number | null;
  account_name: string | null;
  lead_name: string | null;
  opportunity_name: string | null;
  created_at: string;
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

function mapActivity(raw: BackendActivity): Activity {
  return {
    id: String(raw.id),
    type: raw.type as Activity['type'],
    title: raw.title,
    description: raw.description ?? undefined,
    accountId: raw.account_id != null ? String(raw.account_id) : undefined,
    accountName: raw.account_name ?? undefined,
    leadId: raw.lead_id != null ? String(raw.lead_id) : undefined,
    leadName: raw.lead_name ?? undefined,
    opportunityId: raw.opportunity_id != null ? String(raw.opportunity_id) : undefined,
    opportunityName: raw.opportunity_name ?? undefined,
    createdAt: raw.created_at,
  };
}

// ─── Fetch Activities ─────────────────────────────────────────────────────────

export interface FetchActivitiesParams {
  accountId?: string;
  leadId?: string;
  opportunityId?: string;
  type?: string;
  limit?: number;
}

export async function fetchActivities(params?: FetchActivitiesParams): Promise<Activity[]> {
  const queryParams: Record<string, string | number> = {};

  if (params?.accountId) queryParams.account_id = params.accountId;
  if (params?.leadId) queryParams.lead_id = params.leadId;
  if (params?.opportunityId) queryParams.opportunity_id = params.opportunityId;
  if (params?.type) queryParams.type = params.type;
  if (params?.limit) queryParams.limit = params.limit;

  const data = await get<BackendActivity[]>('/activities', { params: queryParams });
  return data.map(mapActivity);
}

// ─── Create Activity ──────────────────────────────────────────────────────────

export async function createActivity(payload: ActivityCreatePayload): Promise<Activity> {
  const body: Record<string, unknown> = {
    type: payload.type,
    title: payload.title,
  };

  if (payload.description) body.description = payload.description;
  if (payload.accountId) body.account_id = Number(payload.accountId);
  if (payload.leadId) body.lead_id = Number(payload.leadId);
  if (payload.opportunityId) body.opportunity_id = Number(payload.opportunityId);

  const data = await post<BackendActivity>('/activities', body);
  return mapActivity(data);
}

// ─── Delete Activity ──────────────────────────────────────────────────────────

export async function deleteActivity(id: string): Promise<void> {
  await del(`/activities/${id}`);
}
