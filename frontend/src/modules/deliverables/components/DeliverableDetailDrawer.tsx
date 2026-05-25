import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { useDeliverable, useUpdateDeliverable } from '@/hooks/useQueries';
import { DeliverableStatusBadge } from './DeliverableStatusBadge';
import { FileText, Calendar, User, Clock, Building } from 'lucide-react';
import { toast } from 'sonner';

interface DeliverableDetailDrawerProps {
  id: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeliverableDetailDrawer({ id, open, onOpenChange }: DeliverableDetailDrawerProps) {
  const { data: deliverable, isLoading } = useDeliverable(id || '');
  const { mutateAsync: updateDeliverable } = useUpdateDeliverable();

  if (!id) return null;

  const handleStatusChange = async (newStatus: any) => {
    try {
      await updateDeliverable({ id, payload: { status: newStatus } });
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update status");
    }
  };

  const isOverdue = deliverable?.dueDate && new Date(deliverable.dueDate) < new Date() && deliverable.status !== 'completed' && deliverable.status !== 'approved';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md md:max-w-lg lg:max-w-xl p-0 flex flex-col gap-0 border-l border-border shadow-2xl">
        {isLoading || !deliverable ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <SheetHeader className="px-6 py-5 border-b border-border bg-muted/20">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      {deliverable.type.replace('_', ' ')}
                    </span>
                    {deliverable.priority === 'critical' && (
                      <span className="text-[10px] uppercase font-bold tracking-widest text-red-500 bg-red-500/10 px-2 py-0.5 rounded-sm">
                        Critical
                      </span>
                    )}
                  </div>
                  <SheetTitle className="text-2xl font-bold leading-tight">
                    {deliverable.title}
                  </SheetTitle>
                  {deliverable.opportunityName && (
                    <SheetDescription className="mt-2 text-base text-foreground flex items-center gap-2">
                      <Building className="w-4 h-4 text-muted-foreground" />
                      {deliverable.opportunityName}
                    </SheetDescription>
                  )}
                </div>
              </div>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-8">
                
                {/* Meta details */}
                <div className="grid grid-cols-2 gap-y-6 gap-x-4 p-4 rounded-xl border border-border/50 bg-card">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Status</label>
                    <select
                      value={deliverable.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="text-sm font-medium bg-transparent border-none p-0 focus:ring-0 cursor-pointer w-full text-foreground"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="internal_review">Internal Review</option>
                      <option value="sent_to_client">Sent to Client</option>
                      <option value="approved">Approved</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Owner</label>
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] shrink-0">
                        <User className="w-3 h-3" />
                      </div>
                      {deliverable.ownerName || 'Unassigned'}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Due Date</label>
                    <div className={`flex items-center gap-2 text-sm font-medium ${isOverdue ? 'text-red-500' : ''}`}>
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      {deliverable.dueDate || 'No date set'}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Created</label>
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {new Date(deliverable.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    Description
                  </h4>
                  <div className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed p-4 rounded-xl border border-border/50 bg-muted/10 min-h-[100px]">
                    {deliverable.description || <span className="text-muted-foreground italic">No description provided.</span>}
                  </div>
                </div>

                {/* Notes (editable in the future) */}
                <div>
                  <h4 className="text-sm font-semibold mb-3">Internal Notes</h4>
                  <div className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed p-4 rounded-xl border border-border/50 bg-muted/10 min-h-[100px]">
                    {deliverable.notes || <span className="text-muted-foreground italic">No internal notes.</span>}
                  </div>
                </div>

              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
