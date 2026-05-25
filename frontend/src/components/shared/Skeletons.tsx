import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface SkeletonCardProps {
  className?: string;
}

export function SkeletonCard({ className }: SkeletonCardProps) {
  return (
    <Card className={cn("overflow-hidden border-border/50", className)}>
      <CardHeader className="p-4 pb-2 space-y-0">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 w-full">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <Skeleton className="h-8 w-8 rounded-md shrink-0" />
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-border/40">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-2 w-16 rounded-full" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface SkeletonKanbanProps {
  columns?: number;
  cardsPerColumn?: number;
  className?: string;
}

export function SkeletonKanban({ columns = 4, cardsPerColumn = 3, className }: SkeletonKanbanProps) {
  return (
    <div className={cn("flex gap-6 overflow-x-auto pb-4 h-full min-h-[600px]", className)}>
      {Array.from({ length: columns }).map((_, colIndex) => (
        <div 
          key={colIndex} 
          className="flex flex-col gap-3 min-w-[320px] w-[320px] bg-muted/20 rounded-2xl p-4 border border-border/40 shrink-0"
        >
          {/* Column Header Skeleton */}
          <div className="flex items-center justify-between pb-2 border-b border-border/40">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-5 rounded-full" />
            </div>
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>

          {/* Column Cards Skeleton */}
          <div className="flex flex-col gap-3 flex-1 mt-1">
            {Array.from({ length: cardsPerColumn }).map((_, cardIndex) => (
              <SkeletonCard key={cardIndex} className="bg-background/50 border-border/40 shadow-none" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
