import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { ActivityTimeline, ActivityComposer } from '@/components/activity';

export default function ActivitiesPage() {
  const { data: activities = [], isLoading } = useActivities();
  const { mutate: logActivity, isPending: isLogging } = useCreateActivity();

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto h-[calc(100vh-theme(spacing.16))] overflow-y-auto">
      <PageHeader
        title="All Activities"
        description="Global activity feed across the entire platform"
      />

      <div className="space-y-6">
        <ActivityComposer
          onSubmit={logActivity}
          isPending={isLogging}
        />
        
        <Card>
          <CardContent className="p-6">
            <ActivityTimeline
              activities={activities}
              isLoading={isLoading}
              emptyMessage="No activities found."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
