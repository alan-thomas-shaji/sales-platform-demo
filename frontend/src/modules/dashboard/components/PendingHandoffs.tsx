import { ClipboardList, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePendingHandoffs } from '@/hooks/useDashboard';
import { useNavigate } from 'react-router-dom';

function PendingHandoffRow({
  title,
  opportunityName,
  accountName,
  onClick,
}: {
  title: string;
  opportunityName: string;
  accountName: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-start gap-3 py-3 border-b border-border last:border-0 transition-colors -mx-6 px-6',
        onClick && 'group cursor-pointer hover:bg-amber-50/50 dark:hover:bg-amber-950/20',
      )}
    >
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/10 shrink-0 mt-0.5">
        <ClipboardList className="w-4 h-4 text-amber-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate leading-tight">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {opportunityName} · {accountName}
        </p>
      </div>
    </div>
  );
}

export function PendingHandoffs() {
  const { data: items = [], isLoading } = usePendingHandoffs();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Card className="border-amber-200/60">
        <CardHeader className="pb-2">
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="pt-0 pb-2 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-amber-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <CardTitle>Pending Handoffs</CardTitle>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-amber-700 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
              {items.length} items
            </span>
            <button
              type="button"
              onClick={() => navigate('/opportunities')}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
            >
              View opportunities
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 pb-2">
        {items.length === 0 ? (
          <div className="text-sm text-muted-foreground py-4">
            All handoff checklist items are complete.
          </div>
        ) : (
          items.map((item) => (
            <PendingHandoffRow
              key={item.id}
              title={item.title}
              opportunityName={item.opportunityName}
              accountName={item.accountName}
              onClick={() =>
                navigate(`/opportunities?selected=${item.opportunityId}`)
              }
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
