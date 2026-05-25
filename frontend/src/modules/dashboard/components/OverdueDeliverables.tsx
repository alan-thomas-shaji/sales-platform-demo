import { AlertCircle, Calendar, ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useOverdueDeliverables } from '@/hooks/useDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';

// ─── Types ────────────────────────────────────────────────────────────────────

type Priority = 'critical' | 'high' | 'medium' | 'low';

interface OverdueItem {
  id: string;
  title: string;
  account: string;
  priority: Priority;
  daysOverdue: number;
  assigneeInitials: string;
  dueDate: string;
}

// Mock data removed, driven by useOverdueDeliverables

// ─── Priority Config ──────────────────────────────────────────────────────────

const PRIORITY_CONFIG: Record<Priority, { variant: 'danger' | 'warning' | 'default' | 'outline'; label: string }> = {
  critical: { variant: 'danger',  label: 'Critical' },
  high:     { variant: 'warning', label: 'High'     },
  medium:   { variant: 'default', label: 'Medium'   },
  low:      { variant: 'outline', label: 'Low'      },
};

// ─── Sub-component ────────────────────────────────────────────────────────────

function OverdueRow({ item, onClick }: { item: OverdueItem; onClick?: () => void }) {
  const { variant, label } = PRIORITY_CONFIG[item.priority];

  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 py-3 border-b border-border last:border-0 transition-colors -mx-6 px-6",
        onClick ? "group cursor-pointer hover:bg-red-50/50 dark:hover:bg-red-950/20" : ""
      )}
    >
      {/* Red alert icon */}
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/10 shrink-0 mt-0.5">
        <AlertCircle className="w-4 h-4 text-red-500" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-foreground truncate leading-tight">{item.title}</p>
          <Badge variant={variant} className="shrink-0 text-[10px]">
            {label}
          </Badge>
        </div>

        <p className="mt-0.5 text-xs text-muted-foreground">{item.account}</p>

        <div className="mt-1.5 flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
            <AlertCircle className="w-3 h-3" />
            {item.daysOverdue}d overdue
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="w-3 h-3" />
            Was due {item.dueDate}
          </span>
        </div>
      </div>

      {/* Assignee avatar */}
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-400/60 to-red-500/60 flex items-center justify-center shrink-0">
        <span className="text-[9px] font-bold text-white">{item.assigneeInitials}</span>
      </div>
    </div>
  );
}

export function OverdueDeliverables() {
  const { data: OVERDUE_ITEMS = [], isLoading } = useOverdueDeliverables();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Card className="border-red-200/60">
        <CardHeader className="pb-2">
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="pt-0 pb-2 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-red-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <CardTitle>Overdue Deliverables</CardTitle>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-red-600 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
              {OVERDUE_ITEMS.length} items
            </span>
            <button 
              onClick={() => navigate('/deliverables')}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
            >
              View all
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 pb-2">
        <div className="space-y-0">
          {OVERDUE_ITEMS.length === 0 ? (
            <div className="text-sm text-muted-foreground py-4">No overdue deliverables. Great job!</div>
          ) : (
            OVERDUE_ITEMS.map((item) => (
              <OverdueRow 
                key={item.id} 
                item={item} 
                onClick={() => navigate(`/deliverables?selected=${item.id}`)}
              />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
