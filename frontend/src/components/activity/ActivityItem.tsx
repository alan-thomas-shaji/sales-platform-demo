/**
 * ActivityItem.tsx
 *
 * Reusable single-activity row for timelines.
 * Displays a type-mapped icon, title, description, timestamp, and type badge.
 */

import {
  Mail,
  Calendar,
  Phone,
  FileText,
  CheckSquare,
  Send,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { Activity, ActivityType } from '@/types';

// ─── Icon + colour config by activity type ────────────────────────────────────

const ACTIVITY_CONFIG: Record<ActivityType, {
  icon: LucideIcon;
  bg: string;
  color: string;
  label: string;
}> = {
  email:         { icon: Mail,        bg: 'bg-rose-500/10',    color: 'text-rose-500',    label: 'Email' },
  meeting:       { icon: Calendar,    bg: 'bg-blue-500/10',    color: 'text-blue-500',    label: 'Meeting' },
  call:          { icon: Phone,       bg: 'bg-emerald-500/10', color: 'text-emerald-500', label: 'Call' },
  note:          { icon: FileText,    bg: 'bg-amber-500/10',   color: 'text-amber-500',   label: 'Note' },
  task:          { icon: CheckSquare, bg: 'bg-violet-500/10',  color: 'text-violet-500',  label: 'Task' },
  proposal_sent: { icon: Send,       bg: 'bg-sky-500/10',     color: 'text-sky-500',     label: 'Proposal' },
};

// ─── Component ────────────────────────────────────────────────────────────────

interface ActivityItemProps {
  activity: Activity;
  className?: string;
}

export function ActivityItem({ activity, className }: ActivityItemProps) {
  const config = ACTIVITY_CONFIG[activity.type] ?? ACTIVITY_CONFIG.note;
  const { icon: Icon, bg, color, label } = config;

  const timestamp = (() => {
    try {
      const d = new Date(activity.createdAt);
      if (isNaN(d.getTime())) return activity.createdAt;
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60_000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHrs = Math.floor(diffMins / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      const diffDays = Math.floor(diffHrs / 24);
      if (diffDays < 7) return `${diffDays}d ago`;
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return activity.createdAt;
    }
  })();

  return (
    <div className={cn('flex items-start gap-3 py-3 relative', className)}>
      {/* Icon */}
      <div className={cn('flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mt-0.5 z-10', bg)}>
        <Icon className={cn('w-4 h-4', color)} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-foreground leading-tight">
            {activity.title}
          </p>
          <Badge variant="outline" className="text-[10px] shrink-0 capitalize">
            {label}
          </Badge>
        </div>
        {activity.description && (
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
            {activity.description}
          </p>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground/70">{timestamp}</p>
      </div>
    </div>
  );
}
