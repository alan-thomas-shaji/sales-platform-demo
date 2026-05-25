import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Building2, DollarSign, GripVertical, User } from 'lucide-react';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Lead } from '@/types';

interface LeadCardProps {
  lead: Lead;
}

const STAGE_CONFIG = {
  new: { label: 'New', variant: 'info' },
  contacted: { label: 'Contacted', variant: 'default' },
  qualified: { label: 'Qualified', variant: 'success' },
  disqualified: { label: 'Disqualified', variant: 'danger' },
} as const;

const SOURCE_LABELS: Record<string, string> = {
  inbound: 'Inbound',
  outbound: 'Outbound',
  referral: 'Referral',
  event: 'Event',
  web: 'Web',
};

function formatCurrency(value?: number) {
  if (value === undefined || value === null) return '—';
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

export function LeadCard({ lead }: LeadCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: lead.id,
    data: {
      type: 'Lead',
      item: lead,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  const statusCfg = STAGE_CONFIG[lead.status];

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="opacity-50 ring-2 ring-primary rounded-xl h-[130px] bg-card border border-border"
      />
    );
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative flex flex-col gap-2 hover:border-primary/50 hover:shadow-md transition-all bg-card cursor-grab active:cursor-grabbing',
      )}
      {...attributes}
      {...listeners}
    >
      <CardHeader className="p-4 pb-0 flex flex-row items-start justify-between space-y-0">
        <div className="flex flex-col gap-1 min-w-0 pr-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm truncate text-foreground">
              {lead.company || 'Unknown Company'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <User className="w-3.5 h-3.5" />
            <span className="truncate">
              {lead.firstName} {lead.lastName}
            </span>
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
            {formatCurrency(lead.estimatedValue)}
          </div>
          
          <Badge variant="outline" className="text-[10px] font-medium uppercase tracking-wider px-1.5 py-0">
            {SOURCE_LABELS[lead.source] || lead.source}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={statusCfg.variant as any} className="text-xs">
            {statusCfg.label}
          </Badge>
          
          {lead.score !== undefined && (
            <span className={cn(
              "text-xs font-semibold tabular-nums ml-auto",
              lead.score >= 80 ? "text-emerald-600" :
              lead.score >= 50 ? "text-amber-600" : "text-red-600"
            )}>
              Score: {lead.score}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
