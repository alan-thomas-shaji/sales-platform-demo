import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useOpportunities } from '@/hooks/useQueries';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import {
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  STAGE_BADGE_VARIANT,
  STAGE_BAR_COLORS,
  isOpenPipelineStage,
} from '@/modules/opportunities/stageConfig';
import type { Opportunity, OpportunityStage } from '@/types';

function formatAmount(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

function weightedAmount(amount: number, probability: number) {
  return amount * (probability / 100);
}

function ownerInitials(ownerName: string) {
  const parts = ownerName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (ownerName || 'U').substring(0, 2).toUpperCase();
}

function daysSince(dateStr: string) {
  if (!dateStr) return 0;
  const created = new Date(dateStr);
  if (Number.isNaN(created.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - created.getTime()) / 86_400_000));
}

interface StageSummaryRow {
  stage: OpportunityStage;
  label: string;
  count: number;
  value: string;
  weighted: string;
  pct: number;
  rawValue: number;
  barColor: string;
}

interface PipelineRow {
  opp: Opportunity;
  daysInStage: number;
}

function OpportunityRow({
  row,
  onClick,
}: {
  row: PipelineRow;
  onClick?: () => void;
}) {
  const { opp, daysInStage } = row;
  const stage = opp.stage;

  return (
    <tr
      onClick={onClick}
      className="group hover:bg-muted/30 transition-colors cursor-pointer border-b border-border last:border-0"
    >
      <td className="px-5 py-3">
        <p className="text-sm font-semibold text-foreground leading-tight">{opp.name}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{opp.accountName}</p>
      </td>
      <td className="px-4 py-3">
        <div className="space-y-1.5">
          <Badge variant={STAGE_BADGE_VARIANT[stage]}>{STAGE_LABELS[stage]}</Badge>
          <div className="w-20 h-1 rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                STAGE_BAR_COLORS[stage],
              )}
              style={{ width: `${opp.probability}%` }}
            />
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm font-bold text-foreground tabular-nums">
        {formatAmount(opp.amount)}
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            'text-xs font-semibold tabular-nums',
            opp.probability >= 75
              ? 'text-emerald-600'
              : opp.probability >= 50
                ? 'text-amber-600'
                : 'text-muted-foreground',
          )}
        >
          {opp.probability}%
        </span>
      </td>
      <td className="hidden md:table-cell px-4 py-3 text-xs text-muted-foreground">
        {opp.expectedCloseDate
          ? new Date(opp.expectedCloseDate).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })
          : '—'}
      </td>
      <td className="hidden lg:table-cell px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary/60 to-blue-400/60 flex items-center justify-center shrink-0">
            <span className="text-[9px] font-bold text-white">
              {ownerInitials(opp.ownerId)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground truncate">
            {opp.ownerId || 'Unassigned'}
          </span>
        </div>
      </td>
      <td className="hidden xl:table-cell px-5 py-3 text-right">
        <span
          className={cn(
            'text-xs font-medium',
            daysInStage > 10
              ? 'text-red-500'
              : daysInStage > 5
                ? 'text-amber-500'
                : 'text-muted-foreground',
          )}
        >
          {daysInStage > 0 ? `${daysInStage}d` : '—'}
        </span>
      </td>
    </tr>
  );
}

export function PipelineOverview() {
  const { data: opportunities = [], isLoading } = useOpportunities({ limit: 200 });
  const navigate = useNavigate();

  const {
    stageSummaries,
    openDealCount,
    openTotalValue,
    openWeightedValue,
    activeTableRows,
  } = useMemo(() => {
    const byStage = new Map<OpportunityStage, Opportunity[]>();
    for (const stage of OPPORTUNITY_STAGES) {
      byStage.set(stage.id, []);
    }
    for (const opp of opportunities) {
      const bucket = byStage.get(opp.stage);
      if (bucket) bucket.push(opp);
      else byStage.set(opp.stage, [opp]);
    }

    let openDealCount = 0;
    let openTotalValue = 0;
    let openWeightedValue = 0;

    const stageSummaries: StageSummaryRow[] = [];
    let openPipelineTotalForPct = 0;

    for (const { id: stage } of OPPORTUNITY_STAGES) {
      const opps = byStage.get(stage) ?? [];
      const count = opps.length;
      const rawValue = opps.reduce((sum, o) => sum + o.amount, 0);
      const rawWeighted = opps.reduce(
        (sum, o) => sum + weightedAmount(o.amount, o.probability),
        0,
      );

      if (isOpenPipelineStage(stage)) {
        openDealCount += count;
        openTotalValue += rawValue;
        openWeightedValue += rawWeighted;
        openPipelineTotalForPct += rawValue;
      }

      if (count > 0) {
        stageSummaries.push({
          stage,
          label: STAGE_LABELS[stage],
          count,
          value: formatAmount(rawValue),
          weighted: formatAmount(rawWeighted),
          pct: 0,
          rawValue,
          barColor: STAGE_BAR_COLORS[stage],
        });
      }
    }

    for (const summary of stageSummaries) {
      if (isOpenPipelineStage(summary.stage)) {
        summary.pct =
          openPipelineTotalForPct > 0
            ? Math.round((summary.rawValue / openPipelineTotalForPct) * 100)
            : 0;
      }
    }

    const activeTableRows: PipelineRow[] = opportunities
      .filter((o) => isOpenPipelineStage(o.stage))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 12)
      .map((opp) => ({
        opp,
        daysInStage: daysSince(opp.createdAt),
      }));

    return {
      stageSummaries,
      openDealCount,
      openTotalValue,
      openWeightedValue,
      activeTableRows,
    };
  }, [opportunities]);

  if (isLoading) {
    return (
      <Card className="p-6">
        <Skeleton className="w-full h-8 mb-4" />
        <Skeleton className="w-full h-64" />
      </Card>
    );
  }

  const openStageSummaries = stageSummaries.filter((s) =>
    isOpenPipelineStage(s.stage),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Pipeline Overview</CardTitle>
              <CardDescription className="mt-1">
                {openDealCount} open deals ·{' '}
                <span className="font-semibold text-foreground">
                  {formatAmount(openTotalValue)}
                </span>{' '}
                total ·{' '}
                <span className="text-emerald-600 font-semibold">
                  {formatAmount(openWeightedValue)}
                </span>{' '}
                weighted
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => navigate('/opportunities')}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium shrink-0 mt-0.5"
            >
              Full pipeline
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </CardHeader>

        <CardContent className="pt-0 space-y-4">
          {openStageSummaries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              No open opportunities in the pipeline.
            </p>
          ) : (
            <>
              <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5">
                {openStageSummaries.map((s) => (
                  <div
                    key={s.stage}
                    className={cn('h-full transition-all duration-700', s.barColor)}
                    style={{ width: `${s.pct}%` }}
                    title={`${s.label}: ${s.value} (${s.count} deals)`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {stageSummaries.map((s) => (
                  <div key={s.stage} className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <div
                        className={cn('w-2 h-2 rounded-full shrink-0', s.barColor)}
                      />
                      <span className="text-[11px] text-muted-foreground font-medium truncate">
                        {s.label}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-foreground pl-3.5 tabular-nums">
                      {s.value}
                    </p>
                    <p className="text-[11px] text-muted-foreground pl-3.5">
                      {s.count} {s.count === 1 ? 'deal' : 'deals'}
                      {!isOpenPipelineStage(s.stage) && (
                        <span className="text-muted-foreground/70"> · closed</span>
                      )}
                    </p>
                    <p className="text-[10px] text-emerald-600/90 pl-3.5 tabular-nums">
                      {s.weighted} weighted
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle>Active Opportunities</CardTitle>
            <span className="text-xs text-muted-foreground font-medium">
              Top {activeTableRows.length} by value
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {activeTableRows.length === 0 ? (
            <p className="text-sm text-muted-foreground px-5 py-6">
              No active opportunities to display.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Opportunity
                    </th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Stage
                    </th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Value
                    </th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Prob.
                    </th>
                    <th className="hidden md:table-cell text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Close
                    </th>
                    <th className="hidden lg:table-cell text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Owner
                    </th>
                    <th className="hidden xl:table-cell text-right px-5 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      In Stage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeTableRows.map((row) => (
                    <OpportunityRow
                      key={row.opp.id}
                      row={row}
                      onClick={() =>
                        navigate(`/opportunities?selected=${row.opp.id}`)
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
