import { get, post, patch, del } from './client';
import type { Deliverable } from '@/types';

const BASE = '/deliverables';

function transformDeliverable(raw: any): Deliverable {
  return {
    id: String(raw.id),
    title: raw.title,
    description: raw.description || undefined,
    notes: raw.notes || undefined,
    type: raw.type,
    status: raw.status,
    priority: raw.priority,
    opportunityId: raw.opportunity_id ? String(raw.opportunity_id) : undefined,
    opportunityName: raw.opportunity_name || undefined,
    ownerName: raw.owner_name || undefined,
    dueDate: raw.due_date || undefined,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at || raw.created_at,
  };
}

export const deliverablesApi = {
  list: async (params?: { page?: number; pageSize?: number; status?: string; opportunityId?: string; search?: string }) => {
    const data = await get<any[]>(BASE, { params });
    return data.map(transformDeliverable);
  },

  getStats: async () => {
    const data = await get<any>(`${BASE}/stats`);
    return data; // matches DeliverableStats schema
  },

  get: async (id: string) => {
    const data = await get<any>(`${BASE}/${id}`);
    return transformDeliverable(data);
  },

  create: async (payload: Omit<Deliverable, 'id' | 'createdAt' | 'updatedAt' | 'opportunityName'>) => {
    const data = await post<any>(BASE, {
      title: payload.title,
      type: payload.type,
      status: payload.status,
      priority: payload.priority,
      description: payload.description,
      notes: payload.notes,
      owner_name: payload.ownerName,
      opportunity_id: payload.opportunityId ? Number(payload.opportunityId) : null,
      due_date: payload.dueDate || null,
    });
    return transformDeliverable(data);
  },

  update: async (id: string, payload: Partial<Deliverable>) => {
    const patchData: any = {};
    if (payload.title !== undefined) patchData.title = payload.title;
    if (payload.type !== undefined) patchData.type = payload.type;
    if (payload.status !== undefined) patchData.status = payload.status;
    if (payload.priority !== undefined) patchData.priority = payload.priority;
    if (payload.description !== undefined) patchData.description = payload.description;
    if (payload.notes !== undefined) patchData.notes = payload.notes;
    if (payload.ownerName !== undefined) patchData.owner_name = payload.ownerName;
    if (payload.opportunityId !== undefined) patchData.opportunity_id = payload.opportunityId ? Number(payload.opportunityId) : null;
    if (payload.dueDate !== undefined) patchData.due_date = payload.dueDate;

    const data = await patch<any>(`${BASE}/${id}`, patchData);
    return transformDeliverable(data);
  },

  delete: (id: string) => del<void>(`${BASE}/${id}`),
};
