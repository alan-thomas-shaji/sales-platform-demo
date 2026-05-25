import { Mail, Calendar, Phone, FileText, CheckSquare, Send, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

export type ActivityType = 'email' | 'meeting' | 'call' | 'note' | 'task' | 'proposal_sent';

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  timestamp: string;
  description: string;
  author: string;
}

interface ActivityTimelineProps {
  activities: Activity[];
}

const TYPE_CONFIG: Record<ActivityType, { icon: React.ElementType; color: string; bg: string }> = {
  email: { icon: Mail, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  meeting: { icon: Calendar, color: 'text-violet-500', bg: 'bg-violet-500/10' },
  call: { icon: Phone, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  note: { icon: FileText, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  task: { icon: CheckSquare, color: 'text-slate-500', bg: 'bg-slate-500/10' },
  proposal_sent: { icon: Send, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
};

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  if (!activities || activities.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg bg-muted/30">
        No activities recorded yet.
      </div>
    );
  }

  return (
    <div className="relative space-y-6 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:translate-x-0 before:h-full before:w-px before:bg-border/60">
      {activities.map((activity) => {
        const config = TYPE_CONFIG[activity.type];
        const Icon = config.icon;
        
        return (
          <div key={activity.id} className="relative flex items-start gap-4 group">
            {/* Icon */}
            <div className={cn("flex items-center justify-center w-10 h-10 rounded-full shrink-0 z-10 ring-4 ring-background shadow-sm", config.bg)}>
              <Icon className={cn("w-4 h-4", config.color)} />
            </div>
            
            {/* Content Card */}
            <Card className="flex-1 shadow-sm group-hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <h4 className="text-sm font-semibold text-foreground leading-tight">{activity.title}</h4>
                  <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap shrink-0">
                    {activity.timestamp}
                  </span>
                </div>
                
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {activity.description}
                </p>
                
                <div className="mt-3 flex items-center justify-between pt-3 border-t border-border/40">
                  <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-bold text-primary">
                      {activity.author.charAt(0)}
                    </span>
                    {activity.author}
                  </span>
                  <button className="text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
