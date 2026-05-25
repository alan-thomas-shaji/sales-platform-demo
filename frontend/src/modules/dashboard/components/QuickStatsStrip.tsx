import { Trophy, Target, TrendingUp, Percent } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import type { DashboardSummary } from '@/types';

interface QuickStatsStripProps {
  summary?: DashboardSummary;
  isLoading?: boolean;
}

export function QuickStatsStrip({ summary, isLoading }: QuickStatsStripProps) {
  const formatMoney = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val}`;
  };

  const winRate = summary 
    ? Math.round((summary.closedWonCount / Math.max(1, summary.openOpportunities + summary.closedWonCount)) * 100) 
    : 0;

  const QUICK_STATS = [
    {
      label: 'Win Rate',
      value: `${winRate}%`,
      sub: 'Of total opportunities',
      icon: Percent,
      color: 'text-emerald-500',
    },
    {
      label: 'Avg Deal Size',
      value: formatMoney(summary?.avgDealSize ?? 0),
      sub: 'Across won deals',
      icon: TrendingUp,
      color: 'text-blue-500',
    },
    {
      label: 'Quota Attainment',
      value: `${summary?.quotaAttainment ?? 0}%`,
      sub: 'Year to date',
      icon: Target,
      color: 'text-violet-500',
    },
    {
      label: 'Deals Won MTD',
      value: `${summary?.dealsWonMtd ?? 0}`,
      sub: 'This month',
      icon: Trophy,
      color: 'text-amber-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {QUICK_STATS.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:shadow-sm transition-shadow"
          >
            <Icon className={cn('w-5 h-5 shrink-0', stat.color)} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
              {isLoading ? (
                <div className="mt-1 space-y-1.5">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              ) : (
                <>
                  <p className="text-lg font-bold text-foreground tabular-nums leading-tight">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground/80">{stat.sub}</p>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
