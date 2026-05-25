import { useState } from 'react';
import {
  RefreshCw, CheckCircle, XCircle, AlertTriangle,
  Plus, Zap, Clock, ArrowRight, Shield, BarChart2,
  MessageSquare, Database, CreditCard, FileSpreadsheet,
  Mail, Calendar, DownloadCloud, Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

// ─── Types ─────────────────────────────────────────────────────────────────────

type IntegrationStatus = 'connected' | 'disconnected' | 'error' | 'syncing';

interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  status: IntegrationStatus;
  lastSync?: string;
  recordsSynced?: number;
  icon: React.ElementType;
  gradient: string;
  docsUrl?: string;
  supportsMockImport?: boolean;
  importType?: 'emails' | 'meetings';
}

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const INITIAL_INTEGRATIONS: Integration[] = [
  {
    id: 'google-mail', name: 'Google Mail', category: 'Communications',
    description: 'Auto-log emails to leads and opportunities.',
    status: 'disconnected', icon: Mail, gradient: 'from-red-400 to-rose-600',
    supportsMockImport: true, importType: 'emails'
  },
  {
    id: 'google-calendar', name: 'Google Calendar', category: 'Communications',
    description: 'Sync meetings, demos, and discovery calls automatically.',
    status: 'disconnected', icon: Calendar, gradient: 'from-blue-400 to-indigo-600',
    supportsMockImport: true, importType: 'meetings'
  },
  {
    id: 'i1', name: 'Salesforce',    category: 'CRM',
    description: 'Two-way sync of accounts, contacts, and opportunities.',
    status: 'connected',  lastSync: '2 min ago',  recordsSynced: 4821,
    icon: Database,   gradient: 'from-sky-400 to-blue-600',
  },
  {
    id: 'i2', name: 'HubSpot',       category: 'Marketing',
    description: 'Import MQLs, campaigns, and marketing attribution data.',
    status: 'connected',  lastSync: '15 min ago', recordsSynced: 1204,
    icon: BarChart2,  gradient: 'from-orange-400 to-rose-500',
  },
  {
    id: 'i3', name: 'Slack',         category: 'Notifications',
    description: 'Receive real-time deal alerts, pipeline updates, and at-risk notifications.',
    status: 'connected',  lastSync: '1 min ago',  recordsSynced: undefined,
    icon: MessageSquare, gradient: 'from-violet-400 to-purple-600',
  },
  {
    id: 'i4', name: 'QuickBooks',    category: 'Finance',
    description: 'Sync invoices, payments, and ARR data for revenue reporting.',
    status: 'error',      lastSync: '2 days ago', recordsSynced: undefined,
    icon: CreditCard, gradient: 'from-emerald-400 to-teal-600',
  },
];

// ─── Config ────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<IntegrationStatus, {
  label: string;
  variant: 'success' | 'danger' | 'outline' | 'info';
  icon: React.ElementType;
  iconColor: string;
}> = {
  connected:    { label: 'Connected',    variant: 'success', icon: CheckCircle,  iconColor: 'text-emerald-500' },
  disconnected: { label: 'Disconnected', variant: 'outline', icon: XCircle,      iconColor: 'text-muted-foreground' },
  error:        { label: 'Error',        variant: 'danger',  icon: AlertTriangle,iconColor: 'text-red-500' },
  syncing:      { label: 'Syncing…',     variant: 'info',    icon: RefreshCw,    iconColor: 'text-sky-500' },
};

const CATEGORIES = ['All', 'CRM', 'Communications', 'Marketing', 'Notifications', 'Finance'];

// ─── Integration Card ──────────────────────────────────────────────────────────

function IntegrationCard({ 
  integration, 
  onConnect, 
  onImport 
}: { 
  integration: Integration;
  onConnect: (id: string) => void;
  onImport: (id: string, type: 'emails' | 'meetings') => void;
}) {
  const { label, variant, icon: StatusIcon, iconColor } = STATUS_CONFIG[integration.status];
  const Icon = integration.icon;
  const isConnected    = integration.status === 'connected';
  const isError        = integration.status === 'error';
  const isSyncing      = integration.status === 'syncing';

  return (
    <Card className={cn(
      'transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 flex flex-col',
      isError && 'border-red-200',
      isSyncing && 'border-sky-200 shadow-sky-100'
    )}>
      <CardContent className="p-5 flex flex-col flex-1 gap-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Gradient icon */}
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm bg-gradient-to-br',
              integration.gradient,
            )}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{integration.name}</p>
              <p className="text-[11px] text-muted-foreground">{integration.category}</p>
            </div>
          </div>
          <Badge variant={variant} className="shrink-0">
            <StatusIcon className={cn('w-3 h-3 mr-1', isConnected ? 'text-emerald-500' : isError ? 'text-red-500' : isSyncing ? 'text-sky-500 animate-spin' : 'text-muted-foreground')} />
            {label}
          </Badge>
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground leading-relaxed flex-1">{integration.description}</p>

        {/* Meta row */}
        {(integration.lastSync || integration.recordsSynced !== undefined) && (
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            {integration.lastSync && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {integration.lastSync}
              </span>
            )}
            {integration.recordsSynced !== undefined && (
              <span className="flex items-center gap-1">
                <Database className="w-3 h-3" />
                {integration.recordsSynced.toLocaleString()} records
              </span>
            )}
          </div>
        )}

        {/* Error message */}
        {isError && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/5 border border-red-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600">Authentication failed. Please reconnect to resume sync.</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1 border-t border-border mt-auto">
          {isConnected && integration.supportsMockImport && (
            <Button 
              variant="secondary" 
              size="sm" 
              className="w-full text-xs h-8 bg-muted/50 hover:bg-muted"
              onClick={() => onImport(integration.id, integration.importType!)}
              disabled={isSyncing}
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
              ) : (
                <DownloadCloud className="w-3.5 h-3.5 mr-2" />
              )}
              {isSyncing ? 'Importing...' : `Import Sample ${integration.importType}`}
            </Button>
          )}

          <div className="flex items-center justify-between w-full">
            <button className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
              Docs <ArrowRight className="w-3 h-3" />
            </button>
            <div className="flex items-center gap-2">
              {isConnected && !integration.supportsMockImport && (
                <Button variant="ghost" size="icon" className="w-7 h-7" aria-label="Sync now" onClick={() => toast.success('Sync initiated')}>
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                variant={isConnected ? 'outline' : 'primary'}
                size="sm"
                className="h-7 px-3 text-xs"
                onClick={() => {
                  if (!isConnected) onConnect(integration.id);
                  else toast.info('Configuration options coming soon');
                }}
                disabled={isSyncing}
              >
                {isConnected ? 'Configure' : isError ? 'Reconnect' : 'Connect'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Request Integration Modal ─────────────────────────────────────────────────

function RequestIntegrationModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('');
  const [useCase, setUseCase] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Integration request submitted');
    onOpenChange(false);
    setName('');
    setUseCase('');
    setNotes('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Request Integration</DialogTitle>
          <DialogDescription>
            Need a specific tool connected? Let us know what you need.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="integration-name">Integration Name</Label>
            <Input
              id="integration-name"
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="use-case">Primary Use Case</Label>
            <Input
              id="use-case"
              required
              value={useCase}
              onChange={e => setUseCase(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Submit Request</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const connected    = integrations.filter(i => i.status === 'connected').length;
  const errors       = integrations.filter(i => i.status === 'error').length;
  const disconnected = integrations.filter(i => i.status === 'disconnected').length;

  const filtered = activeCategory === 'All'
    ? integrations
    : integrations.filter(i => i.category === activeCategory);

  const handleConnect = (id: string) => {
    // Mock the OAuth connection flow
    setIntegrations(prev => prev.map(i => 
      i.id === id ? { ...i, status: 'syncing' } : i
    ));

    setTimeout(() => {
      setIntegrations(prev => prev.map(i => 
        i.id === id ? { 
          ...i, 
          status: 'connected', 
          lastSync: 'Just now',
          recordsSynced: 0 
        } : i
      ));
    }, 1500);
  };

  const handleImport = (id: string, type: 'emails' | 'meetings') => {
    // Mock the data import flow
    setIntegrations(prev => prev.map(i => 
      i.id === id ? { ...i, status: 'syncing' } : i
    ));

    setTimeout(() => {
      // Mock API call finished
      const importedCount = Math.floor(Math.random() * 50) + 10;
      setIntegrations(prev => prev.map(i => 
        i.id === id ? { 
          ...i, 
          status: 'connected',
          lastSync: 'Just now',
          recordsSynced: (i.recordsSynced || 0) + importedCount
        } : i
      ));
      
      // In a real app we'd dispatch a toast notification here
      toast.success(`Successfully imported ${importedCount} sample ${type}.`);
    }, 2000);
  };

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      <PageHeader
        title="Integrations"
        description={`${connected} connected · ${errors > 0 ? `${errors} error · ` : ''}${disconnected} available`}
        actions={
          <Button id="add-integration" size="sm" variant="outline" onClick={() => setIsRequestOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Request Integration
          </Button>
        }
      />

      {/* Health banner */}
      {errors > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/5 border border-red-500/20">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              {errors} integration{errors > 1 ? 's' : ''} need{errors === 1 ? 's' : ''} attention
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Reconnect failed integrations to resume data sync.
            </p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="shrink-0 text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => toast.success('Error resolved. Reconnection started.')}
          >
            View errors
          </Button>
        </div>
      )}

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Connected',    value: connected,    color: 'text-emerald-600' },
          { label: 'Errors',       value: errors,       color: errors > 0 ? 'text-red-600' : 'text-foreground' },
          { label: 'Available',    value: disconnected, color: 'text-muted-foreground' },
        ].map(({ label, value, color }) => (
          <Card key={label} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-4 text-center">
              <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
              <p className={cn('text-3xl font-bold tabular-nums mt-1', color)}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-medium border transition-all',
              activeCategory === cat
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(integration => (
          <IntegrationCard 
            key={integration.id} 
            integration={integration} 
            onConnect={handleConnect}
            onImport={handleImport}
          />
        ))}
      </div>

      <RequestIntegrationModal open={isRequestOpen} onOpenChange={setIsRequestOpen} />
    </div>
  );
}
