import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;        // percentage delta vs prior period
  changeLabel?: string;  // e.g. "vs last month"
  icon?: React.ElementType;
  iconColor?: string;
  className?: string;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  change,
  changeLabel = 'vs last period',
  icon: Icon,
  iconColor = 'text-primary',
  className,
  loading,
}: StatCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;

  return (
    <Card className={cn('transition-all hover:shadow-md', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">
              {label}
            </p>
            {loading ? (
              <div className="mt-2 h-7 w-24 rounded-md bg-muted animate-pulse" />
            ) : (
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">
                {value}
              </p>
            )}

            {change !== undefined && !loading && (
              <div className="mt-2 flex items-center gap-1">
                {isPositive && <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />}
                {isNegative && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                {!isPositive && !isNegative && <Minus className="w-3.5 h-3.5 text-muted-foreground" />}
                <span
                  className={cn(
                    'text-xs font-medium',
                    isPositive && 'text-emerald-600',
                    isNegative && 'text-red-600',
                    !isPositive && !isNegative && 'text-muted-foreground',
                  )}
                >
                  {isPositive ? '+' : ''}{change?.toFixed(1)}%
                </span>
                <span className="text-xs text-muted-foreground">{changeLabel}</span>
              </div>
            )}
          </div>

          {Icon && (
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted/50 shrink-0 ml-3">
              <Icon className={cn('w-5 h-5', iconColor)} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
