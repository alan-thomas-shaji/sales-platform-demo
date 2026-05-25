import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { cn } from '@/lib/utils';

interface KanbanColumnProps<TItem> {
  id: string;
  title: string;
  items: TItem[];
  renderCard: (item: TItem) => React.ReactNode;
  getValue?: (item: TItem) => number;
}

function formatCurrency(value: number) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

export function KanbanColumn<TItem extends { id: string }>({ 
  id, 
  title, 
  items, 
  renderCard, 
  getValue 
}: KanbanColumnProps<TItem>) {
  // Setup the column as a droppable area for dnd-kit
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: {
      type: 'Column',
      columnId: id,
    },
  });

  const itemIds = useMemo(() => items.map((l) => l.id), [items]);
  const totalValue = getValue ? items.reduce((sum, item) => sum + (getValue(item) || 0), 0) : 0;

  return (
    <div className="flex flex-col gap-3 min-w-[320px] w-[320px] bg-muted/30 rounded-2xl p-4 border border-border/50 flex-shrink-0">
      {/* Column Header */}
      <div className="flex items-center justify-between pb-2 border-b border-border/50">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-foreground tracking-tight">{title}</span>
          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-background border border-border text-[11px] font-semibold text-muted-foreground shadow-sm">
            {items.length}
          </span>
        </div>
        {getValue && (
          <span className="text-xs font-semibold text-muted-foreground tabular-nums bg-background/50 px-2 py-0.5 rounded-md border border-border/50">
            {formatCurrency(totalValue)}
          </span>
        )}
      </div>

      {/* Column Content / Drop Area */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex flex-col gap-3 flex-1 min-h-[200px] rounded-xl transition-colors",
          isOver ? "bg-muted/50 ring-1 ring-primary/20" : ""
        )}
      >
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {items.map((item) => (
            <div key={item.id}>{renderCard(item)}</div>
          ))}
        </SortableContext>
        
        {items.length === 0 && (
          <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground/60 border-2 border-dashed border-border/50 rounded-xl m-1">
            Drop here
          </div>
        )}
      </div>
    </div>
  );
}
