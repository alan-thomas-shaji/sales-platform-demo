import { HandoffProgressCard } from './HandoffProgressCard';
import { ChecklistItem } from './ChecklistItem';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { CheckSquare } from 'lucide-react';
import { useHandoffChecklist, useUpdateHandoffItem } from '@/hooks/useHandoff';
import type { OpportunityStage } from '@/types';

interface HandoffChecklistProps {
  opportunityId: string;
  stage: OpportunityStage;
  className?: string;
}

export function HandoffChecklist({
  opportunityId,
  stage,
  className,
}: HandoffChecklistProps) {
  const { data, isLoading, isError } = useHandoffChecklist(opportunityId, stage);
  const { mutate: updateItem, isPending, variables } = useUpdateHandoffItem(opportunityId);

  const items = data?.items ?? [];
  const completedCount = data?.completedCount ?? 0;
  const totalCount = data?.totalCount ?? 0;

  const toggleTask = (itemId: string, checked: boolean) => {
    updateItem({ itemId, completed: checked });
  };

  if (isLoading) {
    return (
      <div className={cn('flex flex-col gap-4', className)}>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-sm text-destructive">
        Could not load handoff checklist. Please try again.
      </p>
    );
  }

  if (totalCount === 0) {
    return (
      <div className={cn('flex flex-col gap-4', className)}>
        <HandoffProgressCard completedCount={0} totalCount={0} />
        <p className="text-sm text-muted-foreground">
          No handoff checklist items yet for this opportunity.
        </p>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <HandoffProgressCard
        completedCount={completedCount}
        totalCount={totalCount}
      />

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="p-4 pb-3 border-b border-border/40 bg-muted/10">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-primary" />
              Transition Checklist
            </CardTitle>
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {completedCount}/{totalCount} complete
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-2 space-y-0.5">
          {items.map((task) => {
            const isUpdating =
              isPending && variables?.itemId === task.id;
            return (
              <ChecklistItem
                key={task.id}
                id={`handoff-${task.id}`}
                label={task.title}
                checked={task.completed}
                onCheckedChange={(checked) => toggleTask(task.id, checked)}
                className={isUpdating ? 'opacity-60 pointer-events-none' : undefined}
              />
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
