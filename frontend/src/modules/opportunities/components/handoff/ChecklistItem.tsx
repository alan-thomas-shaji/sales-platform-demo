import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface ChecklistItemProps {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}

export function ChecklistItem({ id, label, checked, onCheckedChange, className }: ChecklistItemProps) {
  return (
    <div 
      className={cn(
        "flex items-start space-x-3 rounded-lg border border-transparent p-2 transition-colors hover:bg-muted/50",
        checked && "bg-muted/20 opacity-75",
        className
      )}
    >
      <div className="pt-0.5">
        <Checkbox 
          id={id} 
          checked={checked} 
          onCheckedChange={onCheckedChange}
          className="rounded-full w-5 h-5 transition-transform active:scale-95" 
        />
      </div>
      <div className="grid gap-1.5 leading-none flex-1">
        <label
          htmlFor={id}
          className={cn(
            "text-sm font-medium leading-tight cursor-pointer select-none transition-colors",
            checked ? "text-muted-foreground line-through decoration-muted-foreground/30" : "text-foreground"
          )}
        >
          {label}
        </label>
      </div>
    </div>
  );
}
