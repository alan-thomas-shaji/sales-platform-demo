import { get, post, patch } from './client';
import type { Account, AccountStatus } from '@/types';

const BASE = '/accounts';

function mapAccount(data: any): Account {
  return {
    id: data.id.toString(),
    name: data.name,
    industry: data.industry,
    website: data.website,
    companySize: data.company_size,
    status: data.status,
    arr: data.arr,
    healthScore: data.health_score,
    renewalDate: data.renewal_date,
    ownerName: data.owner_name,
    openOppsCount: data.open_opportunities_count,
    contactsCount: data.contacts_count,
    createdAt: data.created_at,
  };
}

export const accountsApi = {
  list: async (params?: { page?: number; pageSize?: number; search?: string; status?: AccountStatus }) => {
    const raw = await get<any[]>(BASE, { params });
    return raw.map(mapAccount);
  },

  get: async (id: string) => {
    const raw = await get<any>(`${BASE}/${id}`);
    return mapAccount(raw);
  },

  create: async (payload: Partial<Account>) => {
    const backendPayload = {
      name: payload.name,
      industry: payload.industry,
      website: payload.website,
      company_size: payload.companySize,
      status: payload.status,
      arr: payload.arr,
      health_score: payload.healthScore,
      renewal_date: payload.renewalDate,
      owner_name: payload.ownerName,
    };
    const raw = await post<any>(BASE, backendPayload);
    return mapAccount(raw);
  },

  update: async (id: string, payload: Partial<Account>) => {
    const backendPayload: any = {};
    if (payload.name !== undefined) backendPayload.name = payload.name;
    if (payload.industry !== undefined) backendPayload.industry = payload.industry;
    if (payload.website !== undefined) backendPayload.website = payload.website;
    if (payload.companySize !== undefined) backendPayload.company_size = payload.companySize;
    if (payload.status !== undefined) backendPayload.status = payload.status;
    if (payload.arr !== undefined) backendPayload.arr = payload.arr;
    if (payload.healthScore !== undefined) backendPayload.health_score = payload.healthScore;
    if (payload.renewalDate !== undefined) backendPayload.renewal_date = payload.renewalDate;
    if (payload.ownerName !== undefined) backendPayload.owner_name = payload.ownerName;

    const raw = await patch<any>(`${BASE}/${id}`, backendPayload);
    return mapAccount(raw);
  },
};
