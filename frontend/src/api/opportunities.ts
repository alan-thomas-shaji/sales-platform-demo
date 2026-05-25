import { get, post, patch, del } from './client';
import type { Opportunity } from '@/types';

const BASE = '/opportunities';

function transformOpportunity(raw: any): Opportunity {
  return {
    id: String(raw.id),
    name: raw.name,
    accountId: raw.account_id ? String(raw.account_id) : '',
    accountName: raw.account_name || 'Unknown Account',
    stage: raw.stage,
    amount: raw.value || 0,
    probability: raw.probability ?? 50,
    expectedCloseDate: raw.expected_close_date || '',
    ownerId: raw.owner_name || '',
    leadId: raw.lead_id ? String(raw.lead_id) : undefined,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at || raw.created_at,
  };
}

export const opportunitiesApi = {
  list: async (params?: { page?: number; pageSize?: number; stage?: string; accountId?: string; limit?: number; search?: string }) => {
    const data = await get<any[]>(BASE, { params });
    const normalized = data.map(transformOpportunity);
    return normalized;
  },

  pipeline: async () => {
    const data = await get<any>(`${BASE}/pipeline`);
    const stages: Record<string, Opportunity[]> = {};
    for (const [stage, opps] of Object.entries(data.stages || {})) {
      stages[stage] = (opps as any[]).map(transformOpportunity);
    }
    return { stages };
  },

  get: async (id: string) => {
    const data = await get<any>(`${BASE}/${id}`);
    return transformOpportunity(data);
  },

  create: async (payload: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt'>) => {
    const data = await post<any>(BASE, {
      name: payload.name,
      account_id: payload.accountId ? Number(payload.accountId) : null,
      lead_id: payload.leadId ? Number(payload.leadId) : null,
      stage: payload.stage,
      value: payload.amount,
      expected_close_date: payload.expectedCloseDate || null,
      probability: payload.probability,
      owner_name: payload.ownerId || null,
    });
    return transformOpportunity(data);
  },

  update: async (id: string, payload: Partial<Opportunity>) => {
    // Only stage updates are supported by the backend right now via PATCH
    if (payload.stage) {
      const data = await patch<any>(`${BASE}/${id}/stage`, { stage: payload.stage });
      return transformOpportunity(data);
    }
    throw new Error('Only stage updates are supported by backend for Opportunities');
  },

  delete: (id: string) => del<void>(`${BASE}/${id}`),
};
