import { CalendarDays, RefreshCw } from 'lucide-react';
import { KpiGrid } from './components/KpiGrid';
import { QuickStatsStrip } from './components/QuickStatsStrip';
import { PipelineOverview } from './components/PipelineOverview';
import { RecentActivity } from './components/RecentActivity';
import { OverdueDeliverables } from './components/OverdueDeliverables';
import { PendingHandoffs } from './components/PendingHandoffs';
import { useDashboardSummary, useRefreshDashboard } from '@/hooks/useDashboard';
import { ErrorState } from '@/components/shared/StateDisplay';

// ─── Dashboard Header ─────────────────────────────────────────────────────────

function DashboardHeader() {
  const refresh = useRefreshDashboard();
  
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold text-foreground tracking-tight">
          Good morning, Alex 👋
        </h2>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>{today}</span>
          <span className="text-border">·</span>
          <span>Q2 2026</span>
        </div>
      </div>

      <button
        onClick={refresh}
        id="dashboard-refresh"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg px-3 py-1.5 hover:bg-muted/50 self-start sm:self-auto"
        aria-label="Refresh dashboard"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Refresh
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  // Wire up our React Query hook to the backend
  const { data: summary, isLoading, isError, refetch } = useDashboardSummary();

  if (isError) {
    return (
      <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
        <DashboardHeader />
        <ErrorState 
          message="Failed to load dashboard metrics. Please check your connection." 
          onRetry={refetch} 
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">

      {/* ── Header ── */}
      <DashboardHeader />

      {/* ── Primary KPIs ── */}
      <KpiGrid summary={summary} isLoading={isLoading} />

      {/* ── Quick performance strip ── */}
      <QuickStatsStrip summary={summary} isLoading={isLoading} />

      {/* ── Main content grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">

        {/* Left column: pipeline + overdue */}
        <div className="xl:col-span-2 space-y-6">
          <PipelineOverview />
          <PendingHandoffs />
          <OverdueDeliverables />
        </div>

        {/* Right column: activity feed */}
        <div className="xl:col-span-1">
          <RecentActivity />
        </div>
      </div>
    </div>
  );
}
