import { FileText } from 'lucide-react';
import { DeliverableCard } from './DeliverableCard';
import { EmptyState } from '@/components/shared/StateDisplay';
import type { Deliverable } from '@/types';

interface DeliverablesListProps {
  deliverables: Deliverable[];
  onAddDeliverable?: () => void;
  onDeliverableClick?: (id: string) => void;
}

export function DeliverablesList({ deliverables, onAddDeliverable, onDeliverableClick }: DeliverablesListProps) {
  if (deliverables.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 px-4 border-2 border-dashed border-border/50 rounded-2xl bg-muted/10">
        <EmptyState
          icon={FileText}
          title="No deliverables found"
          description="Create your first deliverable to start tracking documents and technical assets for your opportunities."
          actionLabel={onAddDeliverable ? "Create Deliverable" : undefined}
          onAction={onAddDeliverable}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {deliverables.map((deliverable) => (
        <div key={deliverable.id} onClick={() => onDeliverableClick?.(deliverable.id)} className="cursor-pointer">
          <DeliverableCard deliverable={deliverable} />
        </div>
      ))}
    </div>
  );
}
