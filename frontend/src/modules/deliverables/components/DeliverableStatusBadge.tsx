import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { DeliverableStatus } from '@/types';

interface DeliverableStatusBadgeProps {
  status: DeliverableStatus;
  className?: string;
}

const STATUS_CONFIG: Record<DeliverableStatus, { label: string; variant: 'outline' | 'info' | 'warning' | 'default' | 'success' | 'danger'; colorClass?: string }> = {
  not_started:     { label: 'Not Started',     variant: 'outline', colorClass: 'text-slate-500 border-slate-200 bg-slate-50/50' },
  in_progress:     { label: 'In Progress',     variant: 'default', colorClass: 'bg-blue-500 hover:bg-blue-600' },
  internal_review: { label: 'Internal Review', variant: 'warning', colorClass: 'bg-amber-500 hover:bg-amber-600' },
  sent_to_client:  { label: 'Sent to Client',  variant: 'info',    colorClass: 'bg-violet-500 hover:bg-violet-600' },
  approved:        { label: 'Approved',        variant: 'success', colorClass: 'bg-emerald-500 hover:bg-emerald-600' },
  completed:       { label: 'Completed',       variant: 'success', colorClass: 'bg-emerald-600 hover:bg-emerald-700' },
};

export function DeliverableStatusBadge({ status, className }: DeliverableStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.not_started;
  
  return (
    <Badge 
      variant={config.variant} 
      className={cn("shadow-sm font-medium", config.colorClass, className)}
    >
      {config.label}
    </Badge>
  );
}
