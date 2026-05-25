import {
  UserPlus,
  TrendingUp,
  CheckCircle2,
  FileText,
  AlertTriangle,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRecentActivities } from '@/hooks/useDashboard';
import { Skeleton } from '@/components/ui/skeleton';

// ─── Types ────────────────────────────────────────────────────────────────────

type ActivityType = 'lead' | 'opportunity' | 'deal_won' | 'deliverable' | 'overdue';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  timestamp: string;
  meta?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

// Mocks removed, fetching from API

// ─── Activity Icon config ────────────────────────────────────────────────────

const ACTIVITY_ICON: Record<ActivityType, { icon: LucideIcon; bg: string; color: string }> = {
  lead:        { icon: UserPlus,      bg: 'bg-violet-500/10', color: 'text-violet-500' },
  opportunity: { icon: TrendingUp,    bg: 'bg-blue-500/10',   color: 'text-blue-500'   },
  deal_won:    { icon: CheckCircle2,  bg: 'bg-emerald-500/10',color: 'text-emerald-500' },
  deliverable: { icon: FileText,      bg: 'bg-sky-500/10',    color: 'text-sky-500'    },
  overdue:     { icon: AlertTriangle, bg: 'bg-red-500/10',    color: 'text-red-500'    },
};

// ─── Sub-component: ActivityRow ───────────────────────────────────────────────

export function ActivityRow({ item, onClick }: { item: ActivityItem; onClick?: () => void }) {
  const { icon: Icon, bg, color } = ACTIVITY_ICON[item.type];

  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 py-3 -mx-4 px-4 rounded-lg transition-colors",
        onClick ? "group cursor-pointer hover:bg-muted/30" : ""
      )}
    >
      {/* Icon */}
      <div className={cn('flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mt-0.5', bg)}>
        <Icon className={cn('w-4 h-4', color)} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-foreground leading-tight truncate">
            {item.title}
          </p>
          {item.meta && (
            <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
              {item.meta}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground truncate">{item.subtitle}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">{item.timestamp}</p>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';

export function RecentActivity() {
  const { data: ACTIVITY_FEED = [], isLoading } = useRecentActivities();
  const navigate = useNavigate();

  const handleActivityClick = (item: ActivityItem) => {
    if (item.type === 'lead') navigate('/leads');
    else if (item.type === 'deliverable' || item.type === 'overdue') navigate('/deliverables');
    else navigate('/opportunities');
  };

  if (isLoading) {
    return (
      <Card className="flex flex-col h-full">
        <CardHeader className="pb-2">
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="flex-1 pt-0 pb-2 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="w-8 h-8 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Recent Activity</CardTitle>
          <button 
            onClick={() => navigate('/activities')}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium transition-colors"
          >
            View all
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-0 pb-2">
        {/* Timeline connector */}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-4 top-3 bottom-3 w-px bg-border" />

          <div className="space-y-0">
            {ACTIVITY_FEED.length === 0 ? (
              <div className="text-sm text-muted-foreground pl-12 py-4">No recent activity.</div>
            ) : (
              ACTIVITY_FEED.map((item) => (
                <ActivityRow key={item.id} item={item} onClick={() => handleActivityClick(item)} />
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
