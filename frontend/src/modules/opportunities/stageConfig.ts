import type { OpportunityStage } from '@/types';

/** Canonical stage order — matches Opportunities kanban and backend enum values. */
export const OPPORTUNITY_STAGES: { id: OpportunityStage; title: string }[] = [
  { id: 'qualified_opportunity', title: 'Qualified Opportunity' },
  { id: 'discovery', title: 'Discovery' },
  { id: 'solutioning', title: 'Solutioning' },
  { id: 'proposal_drafting', title: 'Proposal Drafting' },
  { id: 'proposal_sent', title: 'Proposal Sent' },
  { id: 'negotiation', title: 'Negotiation' },
  { id: 'closed_won', title: 'Closed Won' },
  { id: 'closed_lost', title: 'Closed Lost' },
  { id: 'delivery_handoff', title: 'Delivery Handoff' },
];

export const STAGE_LABELS: Record<OpportunityStage, string> = Object.fromEntries(
  OPPORTUNITY_STAGES.map((s) => [s.id, s.title]),
) as Record<OpportunityStage, string>;

/** Stages treated as closed / not in "open pipeline" counts (matches dashboard backend). */
export const CLOSED_PIPELINE_STAGES: OpportunityStage[] = [
  'closed_won',
  'closed_lost',
  'delivery_handoff',
];

export function isOpenPipelineStage(stage: OpportunityStage): boolean {
  return !CLOSED_PIPELINE_STAGES.includes(stage);
}

export const STAGE_BADGE_VARIANT: Record<
  OpportunityStage,
  'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline'
> = {
  qualified_opportunity: 'outline',
  discovery: 'info',
  solutioning: 'info',
  proposal_drafting: 'warning',
  proposal_sent: 'warning',
  negotiation: 'default',
  closed_won: 'success',
  closed_lost: 'danger',
  delivery_handoff: 'success',
};

export const STAGE_BAR_COLORS: Record<OpportunityStage, string> = {
  qualified_opportunity: 'bg-slate-400',
  discovery: 'bg-sky-500',
  solutioning: 'bg-cyan-500',
  proposal_drafting: 'bg-amber-500',
  proposal_sent: 'bg-orange-500',
  negotiation: 'bg-blue-500',
  closed_won: 'bg-emerald-500',
  closed_lost: 'bg-red-500',
  delivery_handoff: 'bg-violet-500',
};
