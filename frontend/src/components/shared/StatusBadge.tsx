import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  LEAD_STATUS_CONFIG,
  OPPORTUNITY_STAGE_CONFIG,
  DELIVERABLE_STATUS_CONFIG,
  ACTIVITY_TYPE_CONFIG,
  type ActivityType,
  type StatusConfig
} from '@/config/statuses';
import type { LeadStatus, OpportunityStage, DeliverableStatus } from '@/types';

type BadgeTypeConfig =
  | { type: 'lead'; status: LeadStatus }
  | { type: 'opportunity'; status: OpportunityStage }
  | { type: 'deliverable'; status: DeliverableStatus }
  | { type: 'activity'; status: ActivityType };

export type StatusBadgeProps = BadgeTypeConfig & {
  className?: string;
  showIcon?: boolean;
};

export function StatusBadge({ type, status, className, showIcon = true }: StatusBadgeProps) {
  let config: StatusConfig | undefined;

  switch (type) {
    case 'lead':
      config = LEAD_STATUS_CONFIG[status as LeadStatus];
      break;
    case 'opportunity':
      config = OPPORTUNITY_STAGE_CONFIG[status as OpportunityStage];
      break;
    case 'deliverable':
      config = DELIVERABLE_STATUS_CONFIG[status as DeliverableStatus];
      break;
    case 'activity':
      config = ACTIVITY_TYPE_CONFIG[status as ActivityType];
      break;
  }

  if (!config) {
    return <Badge variant="outline" className={className}>Unknown Status</Badge>;
  }

  const Icon = config.icon;

  return (
    <Badge 
      variant={config.variant} 
      className={cn("shadow-sm font-medium whitespace-nowrap", className)}
    >
      {showIcon && Icon && (
        <Icon 
          className={cn(
            "mr-1.5 -ml-0.5 w-3.5 h-3.5 opacity-80",
            // For outline variant, adjust icon color slightly if needed, or rely on currentColor
          )} 
          strokeWidth={2.5}
        />
      )}
      {config.label}
    </Badge>
  );
}
