import { useState, useEffect } from 'react';
import {
  Plus, Search, MoreHorizontal, UserCheck, Star, Mail,
  Phone, ChevronDown, SlidersHorizontal, ExternalLink, Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/StateDisplay';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { exportToCsv } from '@/utils/export';
import { FilterDialog } from '@/components/shared/FilterDialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { Skeleton } from '@/components/ui/skeleton';
import { useLeads } from '@/hooks/useLeads';
import type { Lead, LeadStatus, LeadSource } from '@/types';
import { AddLeadModal } from './components/AddLeadModal';
import { LeadDetailDrawer } from './components/LeadDetailDrawer';
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_VARIANT,
  PIPELINE_LABELS,
} from './leadConfig';

const SOURCE_LABELS: Record<LeadSource, string> = {
  inbound: 'Inbound', outbound: 'Outbound', referral: 'Referral', event: 'Event', web: 'Web',
};

type FilterTab = 'all' | 'mql' | 'sql' | LeadStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All Leads' },
  { key: 'mql', label: 'MQL' },
  { key: 'sql', label: 'SQL' },
  { key: 'marketing_qualified', label: 'MQL Qualified' },
  { key: 'assigned_to_sales', label: 'Assigned' },
  { key: 'sales_accepted', label: 'Sales Accepted' },
  { key: 'qualified', label: 'SQL Qualified' },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

export function getLogoProps(name: string = '') {
  const letters = name.slice(0, 2).toUpperCase() || 'NA';
  const colors = [
    'from-blue-500 to-indigo-600',
    'from-violet-500 to-purple-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-red-600',
    'from-sky-500 to-cyan-600',
  ];
  const charCode = letters.charCodeAt(0) || 0;
  return { logoLetters: letters, logoColor: colors[charCode % colors.length] };
}

export function getInitials(name?: string | null) {
  if (!name) return "--";

  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// ─── Score Pill ────────────────────────────────────────────────────────────────

function ScorePill({ score }: { score: number }) {
  const cls =
    score >= 80 ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
    score >= 50 ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'       :
                  'bg-red-500/10 text-red-600 border-red-500/20';
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border tabular-nums', cls)}>
      <Star className="w-2.5 h-2.5" />
      {score}
    </span>
  );
}

// ─── Table Row ─────────────────────────────────────────────────────────────────

function LeadRow({ lead, onClick }: { lead: Lead; onClick: () => void }) {
  const label = LEAD_STATUS_LABELS[lead.status] ?? lead.status;
  const variant = LEAD_STATUS_VARIANT[lead.status] ?? 'default';
  const fullName = `${lead.firstName} ${lead.lastName}`;
  const initials = getInitials(fullName);
  const { logoColor } = getLogoProps(fullName);

  return (
    <tr onClick={onClick} className="group hover:bg-muted/30 transition-colors cursor-pointer border-b border-border last:border-0">
      {/* Name + email */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center shrink-0 text-white text-xs font-bold',
            logoColor,
          )}>
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{fullName}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Mail className="w-3 h-3 text-muted-foreground/50" />
              <span className="text-xs text-muted-foreground truncate">{lead.email}</span>
            </div>
          </div>
        </div>
      </td>

      {/* Company + title */}
      <td className="hidden sm:table-cell px-4 py-3.5">
        <p className="text-sm text-foreground font-medium">{lead.company}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{lead.jobTitle}</p>
      </td>

      {/* Pipeline + Status */}
      <td className="px-4 py-3.5">
        <div className="flex flex-col gap-1 items-start">
          <Badge variant="outline" className="text-[10px]">
            {PIPELINE_LABELS[lead.pipelineType]}
          </Badge>
          <Badge variant={variant as 'info' | 'default' | 'success' | 'danger' | 'warning' | 'outline'}>
            {label}
          </Badge>
        </div>
      </td>

      {/* Source */}
      <td className="hidden md:table-cell px-4 py-3.5">
        <Badge variant="outline">{SOURCE_LABELS[lead.source] || lead.source}</Badge>
      </td>

      {/* Score */}
      <td className="px-4 py-3.5">
        <ScorePill score={lead.score || 0} />
      </td>

      {/* Phone */}
      <td className="hidden lg:table-cell px-4 py-3.5">
        {lead.phone ? (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Phone className="w-3 h-3" />
            {lead.phone}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>

      {/* Owner */}
      <td className="hidden xl:table-cell px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary/60 to-blue-400/60 flex items-center justify-center shrink-0">
            <span className="text-[9px] font-bold text-white">{getInitials(lead.ownerName)}</span>
          </div>
          <span className="text-xs text-muted-foreground">{lead.ownerName || 'Unassigned'}</span>
        </div>
      </td>

      {/* Created */}
      <td className="hidden xl:table-cell px-4 py-3.5 text-xs text-muted-foreground">
        {lead.createdAt}
      </td>
    </tr>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const [search, setSearch]      = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const listParams =
    activeTab === 'all' || activeTab === 'mql' || activeTab === 'sql'
      ? { search: debouncedSearch || undefined }
      : { status: activeTab, search: debouncedSearch || undefined };

  const { data: allLeads = [], isLoading } = useLeads(listParams);

  const leads =
    activeTab === 'mql'
      ? allLeads.filter((l) => l.pipelineType === 'MQL')
      : activeTab === 'sql'
        ? allLeads.filter((l) => l.pipelineType === 'SQL')
        : allLeads;

  const mqls = leads.filter((l) => l.pipelineType === 'MQL').length;
  const sqls = leads.filter((l) => l.pipelineType === 'SQL').length;
  const avgScore = leads.length > 0 ? Math.round(leads.reduce((s,l)=>s+(l.score||0),0)/leads.length) : 0;

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      <PageHeader
        title="Leads"
        description={`${leads.length} total leads · ${mqls} MQLs · ${sqls} SQLs`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              id="export-leads"
              variant="outline"
              size="sm"
              onClick={() => {
                exportToCsv(leads, 'leads_export');
                toast.success('Export started');
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Export
            </Button>
            <Button id="add-lead" size="sm" onClick={() => setIsAddOpen(true)}>
              <Plus className="w-4 h-4" />
              Add Lead
            </Button>
          </div>
        }
      />

      {/* Score Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Leads',    value: leads.length,   color: 'text-foreground'    },
          { label: 'MQL Pipeline',   value: mqls,           color: 'text-violet-600'    },
          { label: 'SQL Pipeline',   value: sqls,           color: 'text-emerald-600'   },
          { label: 'Avg Score',      value: avgScore,       color: 'text-blue-600' },
        ].map(({ label, value, color }) => (
          <Card key={label} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
              <p className={cn('text-2xl font-bold tabular-nums mt-1', color)}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
          {FILTER_TABS.map(tab => {
            const count =
              tab.key === 'all'
                ? allLeads.length
                : tab.key === 'mql'
                  ? allLeads.filter((l) => l.pipelineType === 'MQL').length
                  : tab.key === 'sql'
                    ? allLeads.filter((l) => l.pipelineType === 'SQL').length
                    : allLeads.filter((l) => l.status === tab.key).length;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                  activeTab === tab.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
                <span className={cn(
                  'text-[10px] px-1.5 py-0.5 rounded-full',
                  activeTab === tab.key ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/10',
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <div className="w-56">
            <Input
              id="lead-search"
              placeholder="Search leads..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button id="filter-leads" variant="outline" size="sm" onClick={() => setIsFilterOpen(true)}>
            <Filter className="w-3.5 h-3.5" />
            Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {!isLoading && leads.length === 0 ? (
            <EmptyState
              title="No leads found"
              description="Try adjusting your filters or search."
              icon={UserCheck}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {[
                      { label: 'Lead',      cls: 'pl-5 pr-4' },
                      { label: 'Company',   cls: 'px-4 hidden sm:table-cell' },
                      { label: 'Status',    cls: 'px-4' },
                      { label: 'Source',    cls: 'px-4 hidden md:table-cell' },
                      { label: 'Score',     cls: 'px-4' },
                      { label: 'Phone',     cls: 'px-4 hidden lg:table-cell' },
                      { label: 'Owner',     cls: 'px-4 hidden xl:table-cell' },
                      { label: 'Added',     cls: 'px-4 hidden xl:table-cell' },
                    ].map(({ label, cls }) => (
                      <th key={label} className={cn(
                        'py-2.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider',
                        cls,
                      )}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="px-5 py-3.5"><Skeleton className="h-9 w-48" /></td>
                        <td className="hidden sm:table-cell px-4 py-3.5"><Skeleton className="h-8 w-24" /></td>
                        <td className="px-4 py-3.5"><Skeleton className="h-6 w-16" /></td>
                        <td className="hidden md:table-cell px-4 py-3.5"><Skeleton className="h-6 w-16" /></td>
                        <td className="px-4 py-3.5"><Skeleton className="h-6 w-12" /></td>
                        <td className="hidden lg:table-cell px-4 py-3.5"><Skeleton className="h-4 w-20" /></td>
                        <td className="hidden xl:table-cell px-4 py-3.5"><Skeleton className="h-6 w-32" /></td>
                        <td className="hidden xl:table-cell px-4 py-3.5"><Skeleton className="h-4 w-20" /></td>
                      </tr>
                    ))
                  ) : leads.map(lead => (
                    <LeadRow 
                      key={lead.id} 
                      lead={lead} 
                      onClick={() => setSelectedId(lead.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <AddLeadModal open={isAddOpen} onOpenChange={setIsAddOpen} />
      <LeadDetailDrawer 
        id={selectedId} 
        open={!!selectedId} 
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }} 
      />
      <FilterDialog open={isFilterOpen} onOpenChange={setIsFilterOpen} />
    </div>
  );
}
