import { useOpportunity } from '@/hooks/useQueries';
import { isHandoffStage } from '@/hooks/useHandoff';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { ActivityTimeline, ActivityComposer } from '@/components/activity';
import { HandoffChecklist } from './handoff';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Building2, User, DollarSign, Target, Calendar } from 'lucide-react';
import type { OpportunityStage } from '@/types';

interface OpportunityDetailDrawerProps {
  opportunityId: string | null;
  onClose: () => void;
}

const STAGE_LABELS: Record<OpportunityStage, string> = {
  qualified_opportunity: 'Qualified',
  discovery: 'Discovery',
  solutioning: 'Solutioning',
  proposal_drafting: 'Proposal Drafting',
  proposal_sent: 'Proposal Sent',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
  delivery_handoff: 'Delivery Handoff',
};

export function OpportunityDetailDrawer({ opportunityId, onClose }: OpportunityDetailDrawerProps) {
  const { data: opp, isLoading } = useOpportunity(opportunityId || '');
  const { data: activities = [], isLoading: activitiesLoading } = useActivities(
    opportunityId ? { opportunityId } : undefined,
  );
  const { mutate: logActivity, isPending: isLogging } = useCreateActivity();

  return (
    <Sheet open={!!opportunityId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="sm:max-w-[500px] w-[90vw] overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle>Opportunity Details</SheetTitle>
        </SheetHeader>

        {isLoading || !opp ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-32 w-full mt-8" />
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">{opp.name}</h2>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="bg-primary/5 text-primary">
                  {STAGE_LABELS[opp.stage]}
                </Badge>
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <Building2 className="w-4 h-4" />
                  {opp.accountName || 'No Account'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" /> Amount
                </span>
                <p className="font-medium">${opp.amount?.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" /> Probability
                </span>
                <p className="font-medium">{opp.probability}%</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Owner
                </span>
                <p className="font-medium">{opp.ownerId || 'Unassigned'}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Close Date
                </span>
                <p className="font-medium">{opp.expectedCloseDate || 'Not set'}</p>
              </div>
            </div>

            {isHandoffStage(opp.stage) && (
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Delivery Handoff</h3>
                <HandoffChecklist opportunityId={opp.id} stage={opp.stage} />
              </div>
            )}

            <div className="border-t pt-6">
              <h3 className="font-semibold mb-4">Activities</h3>
              <ActivityComposer
                onSubmit={logActivity}
                isPending={isLogging}
                opportunityId={opp.id}
                accountId={opp.accountId || undefined}
              />
              <div className="mt-4">
                <ActivityTimeline
                  activities={activities}
                  isLoading={activitiesLoading}
                  emptyMessage="No activities for this opportunity yet."
                />
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
