import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Building2, DollarSign, GripVertical, Calendar, Target } from 'lucide-react';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Opportunity } from '@/types';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onClick?: () => void;
}

const STAGE_LABELS: Record<string, string> = {
  qualified_opportunity: 'Qualified',
  discovery: 'Discovery',
  solutioning: 'Solutioning',
  proposal_drafting: 'Drafting',
  proposal_sent: 'Proposal Sent',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
  delivery_handoff: 'Handoff',
};

function formatCurrency(value?: number) {
  if (value === undefined || value === null) return '—';
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

export function OpportunityCard({ opportunity, onClick }: OpportunityCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: opportunity.id,
    data: {
      type: 'Opportunity',
      item: opportunity,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="opacity-50 ring-2 ring-primary rounded-xl h-[130px] bg-card border border-border"
      />
    );
  }

  // Calculate visual probability indicator
  const probabilityColor = 
    opportunity.probability >= 80 ? "bg-emerald-500" :
    opportunity.probability >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <Card
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      className={cn(
        'group relative flex flex-col gap-2 hover:border-primary/50 hover:shadow-md transition-all bg-card cursor-grab active:cursor-grabbing',
        onClick && 'cursor-pointer'
      )}
      {...attributes}
      {...listeners}
    >
      <CardHeader className="p-4 pb-0 flex flex-row items-start justify-between space-y-0">
        <div className="flex flex-col gap-1 min-w-0 pr-4 w-full">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Building2 className="w-3.5 h-3.5" />
            <span className="truncate">{opportunity.accountName || 'Unknown Account'}</span>
          </div>
          <div className="font-semibold text-sm truncate text-foreground leading-tight mt-0.5">
            {opportunity.name}
          </div>
        </div>

        {/* Drag handle icon - visible on hover for better UX affordance */}
        <div className="absolute top-4 right-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors">
          <GripVertical className="w-4 h-4" />
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-2 flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-1 font-semibold text-foreground">
            <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
            {formatCurrency(opportunity.amount)}
          </div>
          
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="w-3.5 h-3.5" />
            <span>{opportunity.expectedCloseDate}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-1 pt-3 border-t border-border/40">
          <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0 bg-muted text-muted-foreground border-transparent">
            {STAGE_LABELS[opportunity.stage] || opportunity.stage}
          </Badge>
          
          <div className="flex items-center gap-1.5" title={`${opportunity.probability}% Probability`}>
            <Target className="w-3.5 h-3.5 text-muted-foreground" />
            <div className="flex w-12 h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className={cn("h-full rounded-full transition-all", probabilityColor)} 
                style={{ width: `${opportunity.probability}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground ml-0.5 w-6 text-right tabular-nums">
              {opportunity.probability}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
