/**
 * ActivityTimeline.tsx
 *
 * Reusable timeline list component.
 * Renders a vertical connector line with ActivityItem rows.
 * Handles loading, empty, and populated states.
 */

import { ActivityItem } from './ActivityItem';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Activity } from '@/types';

interface ActivityTimelineProps {
  activities: Activity[];
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function ActivityTimeline({
  activities,
  isLoading = false,
  emptyMessage = 'No activities yet.',
  className,
}: ActivityTimelineProps) {
  // ─── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3">
            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ─── Empty ────────────────────────────────────────────────────────────────
  if (activities.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center py-8 text-center', className)}>
        <div className="w-10 h-10 rounded-full bg-muted/60 flex items-center justify-center mb-3">
          <Clock className="w-5 h-5 text-muted-foreground/50" />
        </div>
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  // ─── Timeline ─────────────────────────────────────────────────────────────
  return (
    <div className={cn('relative', className)}>
      {/* Vertical connector line */}
      <div className="absolute left-4 top-4 bottom-4 w-px bg-border" />

      <div className="space-y-0">
        {activities.map((activity) => (
          <ActivityItem key={activity.id} activity={activity} />
        ))}
      </div>
    </div>
  );
}
