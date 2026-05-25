import {
  UserCheck,
  Briefcase,
  DollarSign,
  Trophy,
  AlertCircle,
  Users,
  ClipboardList,
} from 'lucide-react';
import { KpiCard } from './KpiCard';
import type { DashboardSummary } from '@/types';

interface KpiGridProps {
  summary?: DashboardSummary;
  isLoading?: boolean;
}

export function KpiGrid({ summary, isLoading }: KpiGridProps) {
  const formatMoney = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val}`;
  };

  const KPI_CONFIG = [
    {
      label: 'MQL Count',
      value: summary?.mqlCount ?? 0,
      icon: Users,
      iconBg: 'bg-violet-500/10',
      iconColor: 'text-violet-500',
      accentBar: 'bg-violet-500',
    },
    {
      label: 'SQL Count',
      value: summary?.sqlCount ?? 0,
      icon: UserCheck,
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-500',
      accentBar: 'bg-blue-500',
    },
    {
      label: 'Open Opportunities',
      value: summary?.openOpportunities ?? 0,
      icon: Briefcase,
      iconBg: 'bg-sky-500/10',
      iconColor: 'text-sky-500',
      accentBar: 'bg-sky-500',
    },
    {
      label: 'Pipeline Value',
      value: formatMoney(summary?.pipelineValue ?? 0),
      icon: DollarSign,
      iconBg: 'bg-emerald-500/10',
      iconColor: 'text-emerald-500',
      accentBar: 'bg-emerald-500',
    },
    {
      label: 'Closed Won',
      value: summary?.closedWonCount ?? 0,
      icon: Trophy,
      iconBg: 'bg-amber-500/10',
      iconColor: 'text-amber-500',
      accentBar: 'bg-amber-500',
    },
    {
      label: 'Pending Handoffs',
      value: summary?.pendingHandoffs ?? 0,
      icon: ClipboardList,
      iconBg: 'bg-orange-500/10',
      iconColor: 'text-orange-500',
      accentBar: 'bg-orange-500',
    },
    {
      label: 'Overdue Deliverables',
      value: summary?.overdueDeliverables ?? 0,
      icon: AlertCircle,
      iconBg: 'bg-red-500/10',
      iconColor: 'text-red-500',
      accentBar: 'bg-red-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4">
      {KPI_CONFIG.map((kpi, i) => (
        <KpiCard key={i} id={`kpi-${i}`} {...kpi} loading={isLoading} />
      ))}
    </div>
  );
}
