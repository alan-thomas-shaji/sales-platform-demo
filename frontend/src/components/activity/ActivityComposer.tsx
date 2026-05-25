/**
 * ActivityComposer.tsx
 *
 * Reusable inline form for logging a new activity.
 * Supports type selection, title, optional description, and submit.
 * Entity IDs are passed as hidden props so the parent controls context.
 */

import { useState } from 'react';
import {
  Mail,
  Calendar,
  Phone,
  FileText,
  CheckSquare,
  Send,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ActivityType, ActivityCreatePayload } from '@/types';

// ─── Type options ─────────────────────────────────────────────────────────────

const ACTIVITY_TYPES: { value: ActivityType; label: string; icon: React.ElementType }[] = [
  { value: 'note',          label: 'Note',     icon: FileText },
  { value: 'call',          label: 'Call',     icon: Phone },
  { value: 'meeting',       label: 'Meeting',  icon: Calendar },
  { value: 'email',         label: 'Email',    icon: Mail },
  { value: 'task',          label: 'Task',     icon: CheckSquare },
  { value: 'proposal_sent', label: 'Proposal', icon: Send },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface ActivityComposerProps {
  onSubmit: (payload: ActivityCreatePayload) => void;
  isPending?: boolean;
  defaultType?: ActivityType;
  /** Hidden entity IDs — set by the parent to scope the activity. */
  accountId?: string;
  leadId?: string;
  opportunityId?: string;
  className?: string;
}

export function ActivityComposer({
  onSubmit,
  isPending = false,
  defaultType = 'note',
  accountId,
  leadId,
  opportunityId,
  className,
}: ActivityComposerProps) {
  const [type, setType] = useState<ActivityType>(defaultType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showDescription, setShowDescription] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
      type,
      title: title.trim(),
      description: description.trim() || undefined,
      accountId,
      leadId,
      opportunityId,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setShowDescription(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'rounded-lg border border-border bg-muted/20 p-3 space-y-2.5',
        className,
      )}
    >
      {/* Top row: type selector + title */}
      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={(val) => setType(val as ActivityType)}>
          <SelectTrigger className="w-[120px] h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_TYPES.map(({ value, label, icon: Icon }) => (
              <SelectItem key={value} value={value}>
                <div className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What happened?"
          className="flex-1 h-8 text-sm"
          disabled={isPending}
        />
      </div>

      {/* Description toggle + textarea */}
      {showDescription ? (
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add details (optional)..."
          rows={2}
          disabled={isPending}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowDescription(true)}
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronDown className="w-3 h-3" />
          Add details
        </button>
      )}

      {/* Submit */}
      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          disabled={isPending || !title.trim()}
          className="h-7 px-3 text-xs"
        >
          {isPending ? (
            <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin mr-1.5" />
          ) : (
            <Plus className="w-3.5 h-3.5 mr-1.5" />
          )}
          {isPending ? 'Logging...' : 'Log Activity'}
        </Button>
      </div>
    </form>
  );
}
