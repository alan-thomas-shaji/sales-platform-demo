import { get, patch } from './client';

const handoffPath = (opportunityId: string) =>
  `/opportunities/${opportunityId}/handoff-checklist`;

export interface HandoffChecklistItem {
  id: string;
  opportunityId: string;
  title: string;
  completed: boolean;
}

export interface HandoffChecklistResult {
  items: HandoffChecklistItem[];
  completedCount: number;
  totalCount: number;
}

interface BackendHandoffItem {
  id: number;
  opportunity_id: number;
  title: string;
  completed: boolean;
}

interface BackendHandoffChecklist {
  items: BackendHandoffItem[];
  completed_count: number;
  total_count: number;
}

function transformItem(raw: BackendHandoffItem): HandoffChecklistItem {
  return {
    id: String(raw.id),
    opportunityId: String(raw.opportunity_id),
    title: raw.title,
    completed: raw.completed,
  };
}

export async function fetchHandoffChecklist(
  opportunityId: string,
): Promise<HandoffChecklistResult> {
  const data = await get<BackendHandoffChecklist>(handoffPath(opportunityId));
  return {
    items: data.items.map(transformItem),
    completedCount: data.completed_count,
    totalCount: data.total_count,
  };
}

export async function updateHandoffChecklistItem(
  opportunityId: string,
  itemId: string,
  completed: boolean,
): Promise<HandoffChecklistItem> {
  const data = await patch<BackendHandoffItem, { completed: boolean }>(
    `${handoffPath(opportunityId)}/${itemId}`,
    { completed },
  );
  return transformItem(data);
}
