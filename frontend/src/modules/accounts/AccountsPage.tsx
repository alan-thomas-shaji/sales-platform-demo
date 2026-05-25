import { useState } from 'react';
import {
  Building2, Plus, Search, Filter,
  TrendingUp, TrendingDown, Users, DollarSign, Globe, ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/StateDisplay';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { exportToCsv } from '@/utils/export';
import { FilterDialog } from '@/components/shared/FilterDialog';
import { useAccounts } from '@/hooks/useQueries';
import type { Account, AccountStatus } from '@/types';
import { AddAccountModal } from './components/AddAccountModal';
import { AccountDetailDrawer } from './components/AccountDetailDrawer';

// Mock data removed in favour of backend API

// ─── Config ────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<AccountStatus, {
  label: string;
  variant: 'success' | 'warning' | 'info' | 'danger';
}> = {
  active:   { label: 'Active',   variant: 'success' },
  at_risk:  { label: 'At Risk',  variant: 'warning' },
  prospect: { label: 'Prospect', variant: 'info'    },
  churned:  { label: 'Churned',  variant: 'danger'  },
};

type FilterTab = 'all' | AccountStatus;
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'all',      label: 'All' },
  { key: 'active',   label: 'Active' },
  { key: 'at_risk',  label: 'At Risk' },
  { key: 'prospect', label: 'Prospect' },
  { key: 'churned',  label: 'Churned' },
];

// ─── Helpers ────────────────────────────────────────────────────────────────────

export function formatARR(n: number = 0) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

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

function HealthBar({ score }: { score?: number }) {
  if (score === undefined || score === null) return <span className="text-xs text-muted-foreground">—</span>;
  const color =
    score >= 75 ? 'bg-emerald-500' :
    score >= 50 ? 'bg-amber-500'   :
                  'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${score}%` }} />
      </div>
      <span className={cn(
        'text-xs font-semibold tabular-nums',
        score >= 75 ? 'text-emerald-600' : score >= 50 ? 'text-amber-600' : 'text-red-600',
      )}>
        {score}
      </span>
    </div>
  );
}

// ─── Summary Stats ─────────────────────────────────────────────────────────────

function AccountsSummary({ accounts }: { accounts: Account[] }) {
  const totalARR   = accounts.reduce((s, a) => s + (a.arr || 0), 0);
  const activeARR  = accounts.filter(a => a.status === 'active').reduce((s, a) => s + (a.arr || 0), 0);
  const atRiskARR  = accounts.filter(a => a.status === 'at_risk').reduce((s, a) => s + (a.arr || 0), 0);
  const healthAccounts = accounts.filter(a => a.healthScore !== undefined && a.healthScore !== null);
  const avgHealth  = healthAccounts.length > 0 
    ? Math.round(healthAccounts.reduce((s, a) => s + (a.healthScore || 0), 0) / healthAccounts.length)
    : 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'Total ARR',    value: formatARR(totalARR),  icon: DollarSign, color: 'text-emerald-500' },
        { label: 'Active ARR',   value: formatARR(activeARR), icon: TrendingUp, color: 'text-blue-500'    },
        { label: 'At-Risk ARR',  value: formatARR(atRiskARR), icon: TrendingDown, color: 'text-amber-500' },
        { label: 'Avg Health',   value: `${avgHealth}%`,      icon: Users,      color: 'text-violet-500'  },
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
  );
}

// ─── Table Row ─────────────────────────────────────────────────────────────────

function AccountRow({ account, onClick }: { account: Account; onClick: () => void }) {
  const { label, variant } = STATUS_CONFIG[account.status] || STATUS_CONFIG.prospect;
  const { logoLetters, logoColor } = getLogoProps(account.name);
  
  return (
    <tr 
      onClick={onClick}
      className="group hover:bg-muted/30 transition-colors cursor-pointer border-b border-border last:border-0"
    >
      {/* Account */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center shrink-0 text-white text-xs font-bold',
            logoColor,
          )}>
            {logoLetters}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{account.name}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Globe className="w-3 h-3 text-muted-foreground/50" />
              <span className="text-xs text-muted-foreground">{account.website}</span>
            </div>
          </div>
        </div>
      </td>

      {/* Industry */}
      <td className="px-4 py-3.5 text-sm text-muted-foreground">{account.industry}</td>

      {/* Status */}
      <td className="px-4 py-3.5">
        <Badge variant={variant}>{label}</Badge>
      </td>

      {/* ARR */}
      <td className="px-4 py-3.5 text-sm font-bold text-foreground tabular-nums">
        {formatARR(account.arr)}
      </td>

      {/* Health */}
      <td className="hidden md:table-cell px-4 py-3.5">
        <HealthBar score={account.healthScore} />
      </td>

      {/* Open opps */}
      <td className="hidden lg:table-cell px-4 py-3.5 text-center">
        {account.openOppsCount > 0 ? (
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
            {account.openOppsCount}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>

      {/* Contacts */}
      <td className="hidden lg:table-cell px-4 py-3.5 text-sm text-muted-foreground text-center">
        {account.contactsCount}
      </td>

      {/* Renewal */}
      <td className="hidden xl:table-cell px-4 py-3.5 text-xs text-muted-foreground">
        {account.renewalDate || '—'}
      </td>

      {/* Owner */}
      <td className="hidden xl:table-cell px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary/60 to-blue-400/60 flex items-center justify-center shrink-0">
            <span className="text-[9px] font-bold text-white">{getInitials(account.ownerName)}</span>
          </div>
          <span className="text-xs text-muted-foreground">{account.ownerName || 'Unassigned'}</span>
        </div>
      </td>

    </tr>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function AccountsPage() {
  const [search, setSearch]       = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: accounts = [], isLoading } = useAccounts({ 
    status: activeTab === 'all' ? undefined : activeTab,
    search: search || undefined
  });

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      <PageHeader
        title="Accounts"
        description={`${accounts.length} accounts · ${formatARR(accounts.reduce((s,a)=>s+a.arr,0))} total ARR`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              id="export-accounts"
              variant="outline"
              size="sm"
              onClick={() => {
                exportToCsv(accounts, 'accounts_export');
                toast.success('Export started');
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Export
            </Button>
            <Button id="add-account" size="sm" onClick={() => setIsAddOpen(true)}>
              <Plus className="w-4 h-4" />
              Add Account
            </Button>
          </div>
        }
      />

      {/* Summary strip */}
      <AccountsSummary accounts={accounts} />

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Filter tabs */}
        <div className="flex items-center gap-1 p-1 bg-muted rounded-lg overflow-x-auto">
          {FILTER_TABS.map((tab) => {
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
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <div className="w-60">
            <Input
              id="account-search"
              placeholder="Search accounts..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button id="filter-accounts" variant="outline" size="sm" onClick={() => setIsFilterOpen(true)}>
            <Filter className="w-3.5 h-3.5" />
            Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {!isLoading && accounts.length === 0 ? (
            <EmptyState
              title="No accounts found"
              description="Try adjusting your search or filter."
              icon={Building2}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {[
                      { label: 'Account',    cls: 'pl-5 pr-4' },
                      { label: 'Industry',   cls: 'px-4' },
                      { label: 'Status',     cls: 'px-4' },
                      { label: 'ARR',        cls: 'px-4' },
                      { label: 'Health',     cls: 'px-4 hidden md:table-cell' },
                      { label: 'Open Opps', cls: 'px-4 text-center hidden lg:table-cell' },
                      { label: 'Contacts',   cls: 'px-4 text-center hidden lg:table-cell' },
                      { label: 'Renewal',    cls: 'px-4 hidden xl:table-cell' },
                      { label: 'Owner',      cls: 'px-4 hidden xl:table-cell' },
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
                        <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                        <td className="px-4 py-3.5"><Skeleton className="h-6 w-16" /></td>
                        <td className="px-4 py-3.5"><Skeleton className="h-5 w-16" /></td>
                        <td className="hidden md:table-cell px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                        <td className="hidden lg:table-cell px-4 py-3.5 text-center"><Skeleton className="h-6 w-6 rounded-full mx-auto" /></td>
                        <td className="hidden lg:table-cell px-4 py-3.5 text-center"><Skeleton className="h-5 w-4 mx-auto" /></td>
                        <td className="hidden xl:table-cell px-4 py-3.5"><Skeleton className="h-4 w-20" /></td>
                        <td className="hidden xl:table-cell px-4 py-3.5"><Skeleton className="h-6 w-32" /></td>
                      </tr>
                    ))
                  ) : accounts.map(account => (
                    <AccountRow 
                      key={account.id} 
                      account={account} 
                      onClick={() => setSelectedId(account.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Account Modal */}
      <AddAccountModal open={isAddOpen} onOpenChange={setIsAddOpen} />

      {/* Account Detail Drawer */}
      <AccountDetailDrawer
        id={selectedId}
        open={!!selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      
      {/* Filters Modal */}
      <FilterDialog open={isFilterOpen} onOpenChange={setIsFilterOpen} />
    </div>
  );
}
