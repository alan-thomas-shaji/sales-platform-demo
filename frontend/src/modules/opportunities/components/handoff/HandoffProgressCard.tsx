import { CheckCircle2, CircleDashed } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface HandoffProgressCardProps {
  completedCount: number;
  totalCount: number;
  className?: string;
}

export function HandoffProgressCard({ completedCount, totalCount, className }: HandoffProgressCardProps) {
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isComplete = completedCount === totalCount && totalCount > 0;

  return (
    <Card className={cn("overflow-hidden border-border/60", className)}>
      <CardContent className="p-5 flex items-center gap-5">
        
        {/* Circular Progress Indicator */}
        <div className="relative shrink-0 flex items-center justify-center w-14 h-14">
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 36 36">
            <path
              className="text-muted/30"
              stroke="currentColor"
              strokeWidth="3.5"
              fill="transparent"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={cn("transition-all duration-1000 ease-out", isComplete ? "text-emerald-500" : "text-primary")}
              stroke="currentColor"
              strokeWidth="3.5"
              strokeDasharray={`${percentage}, 100`}
              strokeLinecap="round"
              fill="transparent"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <div className="absolute flex items-center justify-center inset-0">
            {isComplete ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <span className="text-xs font-bold text-foreground tabular-nums">
                {percentage}%
              </span>
            )}
          </div>
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-semibold text-foreground">Delivery Handoff</h4>
            {isComplete && (
              <Badge variant="success" className="h-5 px-1.5 text-[10px] bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20">
                Ready
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            {isComplete ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                All requirements met
              </>
            ) : (
              <>
                <CircleDashed className="w-3.5 h-3.5" />
                {completedCount} of {totalCount} items completed
              </>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
