import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAccount } from '@/hooks/useQueries';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { ActivityTimeline, ActivityComposer } from '@/components/activity';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { formatARR, getInitials, getLogoProps } from '../AccountsPage';
import { Globe, Building2, Calendar, Target, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccountDetailDrawerProps {
  id: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AccountDetailDrawer({ id, open, onOpenChange }: AccountDetailDrawerProps) {
  const { data: account, isLoading } = useAccount(id as string);
  const { data: activities = [], isLoading: activitiesLoading } = useActivities(
    id ? { accountId: id } : undefined,
  );
  const { mutate: logActivity, isPending: isLogging } = useCreateActivity();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md md:max-w-lg overflow-y-auto p-0">
        {!id || isLoading || !account ? (
          <div className="p-6 space-y-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-border bg-muted/10">
              <div className="flex items-start gap-4">
                <div className={cn(
                  'w-16 h-16 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 text-white text-xl font-bold shadow-sm',
                  getLogoProps(account.name).logoColor
                )}>
                  {getLogoProps(account.name).logoLetters}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <SheetTitle className="text-xl truncate">{account.name}</SheetTitle>
                    <Badge variant={account.status === 'active' ? 'success' : account.status === 'at_risk' ? 'warning' : account.status === 'churned' ? 'danger' : 'info'}>
                      {account.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                  {account.website && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Globe className="w-3.5 h-3.5" />
                      <a href={`https://${account.website}`} target="_blank" rel="noreferrer" className="hover:underline">{account.website}</a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-8">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Annual Revenue</div>
                  <div className="text-2xl font-bold">{formatARR(account.arr)}</div>
                </div>
                <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Health Score</div>
                  <div className="flex items-end gap-2">
                    <div className="text-2xl font-bold">{account.healthScore ?? '—'}</div>
                    <div className="text-xs text-muted-foreground mb-1">/ 100</div>
                  </div>
                </div>
              </div>

              {/* Details List */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Account Details</h4>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Industry</span>
                    <span className="font-medium">{account.industry || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Renewal</span>
                    <span className="font-medium">{account.renewalDate || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Contacts</span>
                    <span className="font-medium">{account.contactsCount}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Target className="w-4 h-4 text-muted-foreground" />
                    <span className="w-24 text-muted-foreground">Open Opps</span>
                    <span className="font-medium">{account.openOppsCount}</span>
                  </div>
                </div>
              </div>

              {/* Owner */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Account Owner</h4>
                <div className="flex items-center gap-3 bg-muted/20 p-3 rounded-lg border border-border/50">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/80 to-blue-500/80 flex items-center justify-center shrink-0 text-white font-bold">
                    {getInitials(account.ownerName)}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{account.ownerName || 'Unassigned'}</div>
                    <div className="text-xs text-muted-foreground">Account Executive</div>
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
                  accountId={account.id}
                />
                <ActivityTimeline
                  activities={activities}
                  isLoading={activitiesLoading}
                  emptyMessage="No activities for this account yet."
                />
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
