import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export interface KpiCardProps {
  id: string;
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: LucideIcon;
  iconBg: string;      // e.g. 'bg-blue-500/10'
  iconColor: string;   // e.g. 'text-blue-500'
  accentBar?: string;  // e.g. 'bg-blue-500' — top accent line colour
  loading?: boolean;
}

export function KpiCard({
  label,
  value,
  change,
  changeLabel = 'vs last month',
  icon: Icon,
  iconBg,
  iconColor,
  accentBar,
  loading,
}: KpiCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;

  return (
    <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 group">
      {/* Accent bar */}
      {accentBar && (
        <div className={cn('absolute top-0 left-0 right-0 h-0.5', accentBar)} />
      )}

      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          {/* Left: label + value + trend */}
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground truncate">
              {label}
            </p>

            {loading ? (
              <div className="mt-2.5 h-8 w-28 rounded-lg bg-muted animate-pulse" />
            ) : (
              <p className="mt-1.5 text-3xl font-bold text-foreground tabular-nums leading-none">
                {value}
              </p>
            )}

            {change !== undefined && !loading && (
              <div className="mt-2.5 flex items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-1.5 py-0.5',
                    isPositive && 'bg-emerald-500/10 text-emerald-600',
                    isNegative && 'bg-red-500/10 text-red-600',
                    !isPositive && !isNegative && 'bg-muted text-muted-foreground',
                  )}
                >
                  {isPositive && <TrendingUp className="w-3 h-3" />}
                  {isNegative && <TrendingDown className="w-3 h-3" />}
                  {!isPositive && !isNegative && <Minus className="w-3 h-3" />}
                  {isPositive ? '+' : ''}{change.toFixed(1)}%
                </span>
                <span className="text-[11px] text-muted-foreground">{changeLabel}</span>
              </div>
            )}
          </div>

          {/* Right: icon */}
          <div
            className={cn(
              'flex items-center justify-center w-11 h-11 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-110',
              iconBg,
            )}
          >
            <Icon className={cn('w-5 h-5', iconColor)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
