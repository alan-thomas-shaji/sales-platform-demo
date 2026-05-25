import { Calendar, FileText, User, Target, MoreHorizontal, AlertCircle, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DeliverableStatusBadge } from './DeliverableStatusBadge';
import { cn } from '@/lib/utils';
import type { Deliverable, DeliverableType } from '@/types';

interface DeliverableCardProps {
  deliverable: Deliverable;
}

const TYPE_CONFIG: Record<DeliverableType, { label: string; icon: React.ElementType }> = {
  proposal:             { label: 'Proposal',             icon: FileText },
  sow:                  { label: 'SOW',                  icon: FileText },
  estimate:             { label: 'Estimate',             icon: FileText },
  technical_assessment: { label: 'Technical Assessment', icon: Target },
  demo:                 { label: 'Demo',                 icon: Target },
  implementation_plan:  { label: 'Implementation Plan',  icon: FileText },
  other:                { label: 'Other',                icon: FileText },
};

export function DeliverableCard({ deliverable }: DeliverableCardProps) {
  const TypeIcon = TYPE_CONFIG[deliverable.type]?.icon || FileText;
  const typeLabel = TYPE_CONFIG[deliverable.type]?.label || deliverable.type;

  const isOverdue = deliverable.dueDate && new Date(deliverable.dueDate) < new Date() && deliverable.status !== 'completed' && deliverable.status !== 'approved';

  return (
    <Card className="group relative bg-card border border-border hover:shadow-md hover:border-primary/30 transition-all">
      <CardContent className="p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              <TypeIcon className="w-3.5 h-3.5" />
              <span>{typeLabel}</span>
            </div>
            <h3 className="text-base font-bold text-foreground leading-tight truncate">
              {deliverable.title}
            </h3>
            {deliverable.opportunityName && (
              <p className="text-sm text-muted-foreground mt-1 truncate">
                <span className="font-medium">Opp:</span> {deliverable.opportunityName}
              </p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md hover:bg-muted text-muted-foreground shrink-0">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => toast.info('Edit mode coming soon')}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Deliverable
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-700" onClick={() => toast.error('Deliverable deleted')}>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Footer info */}
        <div className="flex items-end justify-between mt-2 pt-4 border-t border-border/40">
          <div className="space-y-3">
            <DeliverableStatusBadge status={deliverable.status} />
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span className="font-medium">{deliverable.ownerName || 'Unassigned'}</span>
              </div>
              {deliverable.dueDate && (
                <div className={cn("flex items-center gap-1.5", isOverdue && "text-red-500 font-bold")}>
                  {isOverdue ? <AlertCircle className="w-3.5 h-3.5" /> : <Calendar className="w-3.5 h-3.5" />}
                  <span>{deliverable.dueDate}</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center shrink-0">
            {deliverable.priority === 'critical' && (
              <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-widest text-red-500 bg-red-500/10 px-2 py-1 rounded-sm">
                Critical
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
