import {
  Activity,
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  Frown,
  Inbox,
  Mail,
  MessageSquare,
  Package,
  Phone,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  Star,
  UserCheck,
  XCircle
} from 'lucide-react';
import type { LeadStatus, OpportunityStage, DeliverableStatus } from '@/types';

export type ActivityType = 'email' | 'meeting' | 'call' | 'note' | 'task' | 'proposal_sent';
export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';

export interface StatusConfig {
  label: string;
  variant: BadgeVariant;
  icon?: React.ElementType;
}

export const LEAD_STATUS_CONFIG: Record<LeadStatus, StatusConfig> = {
  new:          { label: 'New',          variant: 'info',    icon: Inbox },
  contacted:    { label: 'Contacted',    variant: 'outline', icon: MessageSquare },
  qualified:    { label: 'Qualified',    variant: 'success', icon: UserCheck },
  disqualified: { label: 'Disqualified', variant: 'danger',  icon: XCircle },
};

export const OPPORTUNITY_STAGE_CONFIG: Record<OpportunityStage, StatusConfig> = {
  qualified:         { label: 'Qualified',         variant: 'info',    icon: TargetIconWrapper(Crosshair) },
  discovery:         { label: 'Discovery',         variant: 'default', icon: Search },
  solutioning:       { label: 'Solutioning',       variant: 'default', icon: Briefcase },
  proposal_drafting: { label: 'Proposal Drafting', variant: 'warning', icon: FileText },
  proposal_sent:     { label: 'Proposal Sent',     variant: 'info',    icon: Send },
  negotiation:       { label: 'Negotiation',       variant: 'warning', icon: AlertCircle },
  closed_won:        { label: 'Closed Won',        variant: 'success', icon: CheckCircle2 },
  closed_lost:       { label: 'Closed Lost',       variant: 'danger',  icon: Frown },
  delivery_handoff:  { label: 'Delivery Handoff',  variant: 'success', icon: Package },
};

export const DELIVERABLE_STATUS_CONFIG: Record<DeliverableStatus, StatusConfig> = {
  not_started:     { label: 'Not Started',     variant: 'outline', icon: Clock },
  in_progress:     { label: 'In Progress',     variant: 'info',    icon: Rocket },
  internal_review: { label: 'Internal Review', variant: 'warning', icon: ShieldCheck },
  sent_to_client:  { label: 'Sent to Client',  variant: 'info',    icon: Send },
  approved:        { label: 'Approved',        variant: 'success', icon: Star },
  completed:       { label: 'Completed',       variant: 'success', icon: CheckCircle2 },
};

export const ACTIVITY_TYPE_CONFIG: Record<ActivityType, StatusConfig> = {
  email:         { label: 'Email',         variant: 'outline', icon: Mail },
  meeting:       { label: 'Meeting',       variant: 'info',    icon: Calendar },
  call:          { label: 'Call',          variant: 'default', icon: Phone },
  note:          { label: 'Note',          variant: 'outline', icon: FileText },
  task:          { label: 'Task',          variant: 'warning', icon: Activity },
  proposal_sent: { label: 'Proposal Sent', variant: 'success', icon: Send },
};

// Helper for generic crosshair wrapper if needed
function TargetIconWrapper(Icon: React.ElementType) {
  return Icon;
}
