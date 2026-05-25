import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  useLead,
  useUpdateLeadStage,
  useConvertMqlToSql,
  useConvertLead,
} from '@/hooks/useLeads';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { ActivityTimeline, ActivityComposer } from '@/components/activity';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, Building2, User, Star, ArrowRight, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials, getLogoProps } from '../LeadsPage';
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_VARIANT,
  PIPELINE_LABELS,
  isMqlConvertible,
  canCreateOpportunity,
  nextSqlStage,
  SQL_STAGE_FLOW,
} from '../leadConfig';
import type { LeadStatus } from '@/types';

interface LeadDetailDrawerProps {
  id: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LeadDetailDrawer({ id, open, onOpenChange }: LeadDetailDrawerProps) {
  const { data: lead, isLoading } = useLead(id as string);
  const { mutate: updateStage, isPending: isStagePending } = useUpdateLeadStage();
  const { mutate: convertToSql, isPending: isConvertPending } = useConvertMqlToSql();
  const { mutate: createOpportunity, isPending: isOppPending } = useConvertLead();
  const { data: activities = [], isLoading: activitiesLoading } = useActivities(
    id ? { leadId: id } : undefined,
  );
  const { mutate: logActivity, isPending: isLogging } = useCreateActivity();

  const showConvertToSql = lead && isMqlConvertible(lead.pipelineType, lead.status);
  const showSqlProgression =
    lead?.pipelineType === 'SQL' &&
    lead.status !== 'converted' &&
    lead.status !== 'lost';
  const showCreateOpportunity = lead && canCreateOpportunity(lead.pipelineType, lead.status);
  const advanceStage = lead ? nextSqlStage(lead.status) : null;

  const handleConvertToSql = () => {
    if (lead) convertToSql(lead.id);
  };

  const handleAdvanceStage = () => {
    if (lead && advanceStage) {
      updateStage({ id: lead.id, status: advanceStage });
    }
  };

  const handleCreateOpportunity = () => {
    if (!lead) return;
    createOpportunity({
      leadId: lead.id,
      payload: {
        opportunityName: `${lead.company} — ${lead.jobTitle}`,
        amount: lead.estimatedValue,
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md md:max-w-lg overflow-y-auto p-0">
        {!id || isLoading || !lead ? (
          <div className="p-6 space-y-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-border bg-muted/10">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'w-16 h-16 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 text-white text-xl font-bold shadow-sm',
                    getLogoProps(lead.firstName + ' ' + lead.lastName).logoColor,
                  )}
                >
                  {getInitials(lead.firstName + ' ' + lead.lastName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                    <SheetTitle className="text-xl truncate">
                      {lead.firstName} {lead.lastName}
                    </SheetTitle>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="outline">{PIPELINE_LABELS[lead.pipelineType]}</Badge>
                      <Badge variant={LEAD_STATUS_VARIANT[lead.status] ?? 'default'}>
                        {LEAD_STATUS_LABELS[lead.status] ?? lead.status}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{lead.email}</span>
                  </div>
                  {lead.phone && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                      <span>{lead.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 space-y-8">
              {showConvertToSql && (
                <div className="bg-violet-500/5 border border-violet-500/20 rounded-lg p-4 flex flex-col gap-3">
                  <h4 className="font-semibold text-sm">Convert to SQL</h4>
                  <p className="text-xs text-muted-foreground">
                    Accept this marketing-qualified lead into the sales pipeline. Stage
                    will move to Sales Accepted.
                  </p>
                  <Button
                    size="sm"
                    onClick={handleConvertToSql}
                    disabled={isConvertPending}
                    className="w-full"
                  >
                    {isConvertPending ? 'Converting...' : 'Convert to SQL'}
                    {!isConvertPending && <ArrowRight className="w-3.5 h-3.5 ml-2" />}
                  </Button>
                </div>
              )}

              {showSqlProgression && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-3">
                  <h4 className="font-semibold text-sm">SQL Pipeline Progress</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {SQL_STAGE_FLOW.map((stage: LeadStatus) => {
                      const idx = SQL_STAGE_FLOW.indexOf(lead.status);
                      const stageIdx = SQL_STAGE_FLOW.indexOf(stage);
                      const done = stageIdx < idx;
                      const current = stage === lead.status;
                      return (
                        <Badge
                          key={stage}
                          variant={current ? 'default' : done ? 'success' : 'outline'}
                          className="text-[10px]"
                        >
                          {LEAD_STATUS_LABELS[stage]}
                        </Badge>
                      );
                    })}
                  </div>
                  {advanceStage && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleAdvanceStage}
                      disabled={isStagePending}
                      className="w-full"
                    >
                      {isStagePending
                        ? 'Updating...'
                        : `Move to ${LEAD_STATUS_LABELS[advanceStage]}`}
                      {!isStagePending && <ArrowRight className="w-3.5 h-3.5 ml-2" />}
                    </Button>
                  )}
                </div>
              )}

              {showCreateOpportunity && (
                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-4 flex flex-col gap-3">
                  <h4 className="font-semibold text-sm">Create Opportunity</h4>
                  <p className="text-xs text-muted-foreground">
                    This SQL lead is qualified. Create a deal in the opportunities
                    pipeline.
                  </p>
                  <Button
                    size="sm"
                    onClick={handleCreateOpportunity}
                    disabled={isOppPending}
                    className="w-full"
                  >
                    {isOppPending ? 'Creating...' : 'Create Opportunity'}
                    {!isOppPending && <Briefcase className="w-3.5 h-3.5 ml-2" />}
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                    Score
                  </div>
                  <div className="flex items-center gap-2 text-2xl font-bold">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                    {lead.score ?? '—'}
                  </div>
                </div>
                <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                    Est. Value
                  </div>
                  <div className="text-2xl font-bold">
                    {lead.estimatedValue
                      ? `$${lead.estimatedValue.toLocaleString()}`
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Lead Details
                </h4>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Company</span>
                    <span className="font-medium">{lead.company || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Title</span>
                    <span className="font-medium">{lead.jobTitle || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Source</span>
                    <span className="font-medium capitalize">{lead.source || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Lead Owner
                </h4>
                <div className="flex items-center gap-3 bg-muted/20 p-3 rounded-lg border border-border/50">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/80 to-blue-500/80 flex items-center justify-center shrink-0 text-white font-bold">
                    {getInitials(lead.ownerName)}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{lead.ownerName || 'Unassigned'}</div>
                    <div className="text-xs text-muted-foreground">Sales Representative</div>
                  </div>
                </div>
              </div>

              {/* ── Activities ── */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Activities
                </h4>
                <ActivityComposer
                  onSubmit={logActivity}
                  isPending={isLogging}
                  leadId={lead.id}
                  accountId={lead.accountId || undefined}
                />
                <ActivityTimeline
                  activities={activities}
                  isLoading={activitiesLoading}
                  emptyMessage="No activities for this lead yet."
                />
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
