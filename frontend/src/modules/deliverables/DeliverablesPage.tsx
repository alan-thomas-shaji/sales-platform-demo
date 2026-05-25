import { useState, useEffect } from 'react';
import { Plus, Search, SlidersHorizontal, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { exportToCsv } from '@/utils/export';
import { FilterDialog } from '@/components/shared/FilterDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DeliverablesList } from './components/DeliverablesList';
import { CreateDeliverableModal } from './components/CreateDeliverableModal';
import { DeliverableDetailDrawer } from './components/DeliverableDetailDrawer';
import { useDeliverables, useDeliverableStats } from '@/hooks/useQueries';
import type { DeliverableStatus } from '@/types';

type FilterTab = 'all' | DeliverableStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'not_started', label: 'Not Started' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'internal_review', label: 'Internal Review' },
  { key: 'sent_to_client', label: 'Sent to Client' },
  { key: 'approved', label: 'Approved' },
  { key: 'completed', label: 'Completed' },
];

export default function DeliverablesPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch]       = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch real data
  const { data: deliverablesResponse, isLoading } = useDeliverables({
    status: activeTab === 'all' ? undefined : activeTab,
    search: debouncedSearch || undefined,
  });

  const { data: stats } = useDeliverableStats();

  const deliverables = deliverablesResponse || [];

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Deliverables"
        description={`${stats?.total || 0} total active documents`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              id="export-deliverables"
              variant="outline"
              size="sm"
              onClick={() => {
                exportToCsv(deliverables, 'deliverables_export');
                toast.success('Export started');
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Export
            </Button>
            <Button id="add-deliverable" size="sm" onClick={() => setIsModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Deliverable
            </Button>
          </div>
        }
      />

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'In Review',   value: stats?.internal_review || 0, color: 'text-amber-500',   bg: 'bg-amber-500/10' },
          { label: 'In Progress', value: stats?.in_progress || 0,     color: 'text-blue-500',    bg: 'bg-blue-500/10' },
          { label: 'Sent',        value: stats?.sent_to_client || 0,  color: 'text-violet-500',  bg: 'bg-violet-500/10' },
          { label: 'Done',        value: (stats?.completed || 0) + (stats?.approved || 0), color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={cn('rounded-xl border border-border p-4 hover:shadow-sm transition-all', bg)}>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className={cn('text-2xl font-bold tabular-nums mt-1', color)}>{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-muted rounded-lg overflow-x-auto max-w-full">
          {FILTER_TABS.map(tab => {
            const count = tab.key === 'all' 
              ? stats?.total || 0 
              : (stats as any)?.[tab.key] || 0;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap',
                  activeTab === tab.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
                <span className={cn(
                  'text-[10px] px-1.5 py-0.5 rounded-full tabular-nums',
                  activeTab === tab.key ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/10',
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <Input
              id="deliverable-search"
              placeholder="Search deliverables..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button variant="outline" size="icon" className="shrink-0" title="Filters" onClick={() => setIsFilterOpen(true)}>
            <SlidersHorizontal className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <DeliverablesList 
        deliverables={deliverables} 
        onAddDeliverable={() => setIsModalOpen(true)} 
        onDeliverableClick={(id) => setSelectedId(id)}
      />

      {/* Modal */}
      <CreateDeliverableModal 
        open={isModalOpen} 
        onOpenChange={setIsModalOpen} 
      />

      <FilterDialog open={isFilterOpen} onOpenChange={setIsFilterOpen} />

      <DeliverableDetailDrawer
        id={selectedId}
        open={!!selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
