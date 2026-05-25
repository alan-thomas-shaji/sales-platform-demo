import { useState, useMemo, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import { KanbanColumn } from './KanbanColumn';

export interface KanbanStage {
  id: string;
  title: string;
}

function getItemStage(item: { id: string }): string | undefined {
  const record = item as { status?: string; stage?: string };
  return record.status ?? record.stage;
}

interface KanbanBoardProps<TItem extends { id: string }> {
  items: TItem[];
  stages: KanbanStage[];
  onItemStageChange: (itemId: string, newStage: string) => void;
  renderCard: (item: TItem) => React.ReactNode;
  renderActiveCard: (item: TItem) => React.ReactNode;
  getValue?: (item: TItem) => number;
  itemType?: string;
}

export function KanbanBoard<TItem extends { id: string }>({ 
  items, 
  stages, 
  onItemStageChange,
  renderCard,
  renderActiveCard,
  getValue,
  itemType = 'Item'
}: KanbanBoardProps<TItem>) {
  const [activeItem, setActiveItem] = useState<TItem | null>(null);

  // Local state for optimistic updates during drag to keep dnd-kit animations smooth.
  const [localItems, setLocalItems] = useState<TItem[]>(items);
  const [isDragging, setIsDragging] = useState(false);

  // Sync local state when props change, but not while the user is actively dragging
  // to avoid jank or interrupted interactions.
  useEffect(() => {
    if (!isDragging) {
      setLocalItems(items);
    }
  }, [items, isDragging]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // Start dragging after moving 5px
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const columns = useMemo(() => {
    const cols = new Map<string, TItem[]>();
    stages.forEach(s => cols.set(s.id, []));
    
    localItems.forEach(item => {
      const statusValue = (item as any).status || (item as any).stage;
      const col = cols.get(statusValue);
      if (col) {
        col.push(item);
      }
    });
    
    return cols;
  }, [localItems, stages]);

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const item = active.data.current?.item as TItem | undefined;
    if (item) {
      setActiveItem(item);
      setIsDragging(true);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveItem = active.data.current?.type === itemType;
    const isOverItem = over.data.current?.type === itemType;
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveItem) return;

    // Dropping an item over another item
    if (isActiveItem && isOverItem) {
      const activeItemIndex = localItems.findIndex((l) => l.id === activeId);
      const overItemIndex = localItems.findIndex((l) => l.id === overId);

      const newItems = [...localItems];
      const activeStatus = (newItems[activeItemIndex] as any).status || (newItems[activeItemIndex] as any).stage;
      const overStatus = (newItems[overItemIndex] as any).status || (newItems[overItemIndex] as any).stage;
      
      if (activeStatus !== overStatus) {
        if ('status' in newItems[activeItemIndex]) {
          (newItems[activeItemIndex] as any).status = overStatus;
        } else {
          (newItems[activeItemIndex] as any).stage = overStatus;
        }
        setLocalItems(newItems);
      }
    }

    // Dropping an item over an empty column area
    if (isActiveItem && isOverColumn) {
      const activeItemIndex = localItems.findIndex((l) => l.id === activeId);
      const overColumnId = overId as string;

      const newItems = [...localItems];
      const activeStatus = (newItems[activeItemIndex] as any).status || (newItems[activeItemIndex] as any).stage;

      if (activeStatus !== overColumnId) {
        if ('status' in newItems[activeItemIndex]) {
          (newItems[activeItemIndex] as any).status = overColumnId;
        } else {
          (newItems[activeItemIndex] as any).stage = overColumnId;
        }
        setLocalItems(newItems);
      }
    }
  }

  function resolveDropStage(
    over: DragEndEvent['over'],
    activeItemId: string,
  ): string | undefined {
    if (!over) return undefined;

    if (over.data.current?.type === 'Column') {
      return String(over.id);
    }

    if (over.data.current?.type === itemType) {
      const overItem =
        localItems.find((l) => l.id === over.id) ??
        items.find((l) => l.id === over.id);
      return overItem ? getItemStage(overItem) : undefined;
    }

    const localItem = localItems.find((l) => l.id === activeItemId);
    return localItem ? getItemStage(localItem) : undefined;
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const activeItemId = active.id as string;
    const originalItem = items.find((l) => l.id === activeItemId);

    setActiveItem(null);

    if (!originalItem || !over) {
      setIsDragging(false);
      setLocalItems(items);
      return;
    }

    const origStage = getItemStage(originalItem);
    const destStage = resolveDropStage(over, activeItemId);

    setIsDragging(false);

    if (destStage && origStage && destStage !== origStage) {
      setLocalItems((prev) =>
        prev.map((item) => {
          if (item.id !== activeItemId) return item;
          const next = { ...item } as { status?: string; stage?: string };
          if ('status' in next) next.status = destStage;
          if ('stage' in next) next.stage = destStage;
          return next as TItem;
        }),
      );
      onItemStageChange(activeItemId, destStage);
    } else {
      setLocalItems(items);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-6 overflow-x-auto pb-4 h-full min-h-[600px]">
        {stages.map((stage) => (
          <KanbanColumn
            key={stage.id}
            id={stage.id}
            title={stage.title}
            items={columns.get(stage.id) || []}
            renderCard={renderCard}
            getValue={getValue}
          />
        ))}
      </div>

      <DragOverlay>
        {activeItem ? (
          <div className="rotate-3 scale-105 transition-transform cursor-grabbing">
            {renderActiveCard(activeItem)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
