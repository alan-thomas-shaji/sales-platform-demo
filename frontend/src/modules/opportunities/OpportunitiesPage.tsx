import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, Search, TrendingUp, DollarSign, Target, GripVertical
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { KanbanBoard } from '@/components/kanban';
import { OpportunityCard } from './components/OpportunityCard';
import { AddOpportunityModal } from './components/AddOpportunityModal';
import { OpportunityDetailDrawer } from './components/OpportunityDetailDrawer';
import { usePipeline, useUpdateOpportunityStage } from '@/hooks/useQueries';
import { toast } from 'sonner';
import { exportToCsv } from '@/utils/export';
import { FilterDialog } from '@/components/shared/FilterDialog';
import type { OpportunityStage } from '@/types';
import { OPPORTUNITY_STAGES } from './stageConfig';

function fmt(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

export default function OpportunitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => searchParams.get('selected'),
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const fromUrl = searchParams.get('selected');
    if (fromUrl) setSelectedId(fromUrl);
  }, [searchParams]);
  
  // Use TanStack Query hooks for real data fetching and optimistic mutations
  const { data: response, isLoading } = useOpportunities({
    search: debouncedSearch || undefined,
    limit: 200,
  });
  const { moveToStage } = useUpdateOpportunityStage();

  const opps = response || [];

  const totalValue    = opps.reduce((s, o) => s + o.amount, 0);
  const weightedValue = opps.reduce((s, o) => s + (o.amount * o.probability) / 100, 0);
  const wonValue      = opps.filter(o => o.stage === 'closed_won').reduce((s, o) => s + o.amount, 0);
  const openCount     = opps.filter(o => !['closed_won', 'closed_lost'].includes(o.stage)).length;

  function handleStageChange(opportunityId: string, newStage: string) {
    const opp = opps.find((o) => o.id === opportunityId);
    if (!opp) return;
    moveToStage(opp.id, opp.stage, newStage as OpportunityStage);
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto h-[calc(100vh-theme(spacing.16))] flex flex-col">
      <PageHeader
        title="Opportunities"
        description={`${openCount} open deals · ${fmt(totalValue)} pipeline`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              id="export-opportunities"
              variant="outline"
              size="sm"
              onClick={() => {
                exportToCsv(opps, 'opportunities_export');
                toast.success('Export started');
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Export
            </Button>
            <Button id="add-opportunity" size="sm" onClick={() => setIsAddOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Deal
            </Button>
          </div>
        }
      />

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 shrink-0">
        {[
          { label: 'Total Pipeline',    value: fmt(totalValue),    icon: DollarSign, color: 'text-blue-500'    },
          { label: 'Weighted Value',    value: fmt(weightedValue), icon: Target,     color: 'text-violet-500'  },
          { label: 'Closed Won',        value: fmt(wonValue),      icon: TrendingUp, color: 'text-emerald-500' },
          { label: 'Open Deals',        value: openCount,          icon: GripVertical,color:'text-amber-500'   },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted/60 flex items-center justify-center shrink-0">
                <Icon className={cn('w-4 h-4', color)} />
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                <p className="text-lg font-bold text-foreground tabular-nums">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-72">
          <Input
            id="opp-search"
            placeholder="Search opportunities..."
            leftIcon={<Search className="w-3.5 h-3.5" />}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Button id="filter-opportunities" variant="outline" size="sm" onClick={() => setIsFilterOpen(true)}>
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filters
        </Button>
      </div>

      {/* ── Generic Kanban Board ── */}
      <div className="flex-1 min-h-0 relative -mx-6 px-6 pb-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <KanbanBoard
            items={opps}
            stages={OPPORTUNITY_STAGES}
            onItemStageChange={handleStageChange}
            renderCard={(opp) => <OpportunityCard opportunity={opp} onClick={() => setSelectedId(opp.id)} />}
            renderActiveCard={(opp) => <OpportunityCard opportunity={opp} />}
            getValue={(opp) => opp.amount}
            itemType="Opportunity"
          />
        )}
      </div>

      <AddOpportunityModal 
        open={isAddOpen} 
        onOpenChange={setIsAddOpen} 
      />
      
      <OpportunityDetailDrawer
        key={selectedId ?? 'closed'}
        opportunityId={selectedId}
        onClose={() => {
          setSelectedId(null);
          if (searchParams.has('selected')) {
            const next = new URLSearchParams(searchParams);
            next.delete('selected');
            setSearchParams(next, { replace: true });
          }
        }}
      />

      <FilterDialog open={isFilterOpen} onOpenChange={setIsFilterOpen} />
    </div>
  );
}
