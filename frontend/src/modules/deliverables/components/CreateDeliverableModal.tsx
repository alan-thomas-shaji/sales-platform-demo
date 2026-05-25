import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Calendar, AlignLeft, User, Target, Building } from 'lucide-react';
import { toast } from 'sonner';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useCreateDeliverable, useOpportunities } from '@/hooks/useQueries';

interface CreateDeliverableModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const createSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  type: z.enum(['proposal', 'sow', 'estimate', 'technical_assessment', 'demo', 'implementation_plan', 'other']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  ownerName: z.string().min(1, 'Owner name is required'),
  opportunityId: z.string().optional(),
  dueDate: z.string().min(1, 'Due date is required'),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof createSchema>;

export function CreateDeliverableModal({ open, onOpenChange }: CreateDeliverableModalProps) {
  const { mutateAsync: createDeliverable } = useCreateDeliverable();
  const { data: opportunities } = useOpportunities();
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      type: 'proposal',
      priority: 'medium',
      ownerName: 'Aisha Mohammed',
    }
  });

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      await createDeliverable({
        title: data.title,
        type: data.type,
        status: 'not_started',
        priority: data.priority,
        ownerName: data.ownerName,
        opportunityId: data.opportunityId || undefined,
        dueDate: data.dueDate,
        description: data.description,
      });
      toast.success("Deliverable created successfully");
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to create deliverable");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md md:max-w-lg lg:max-w-xl flex flex-col gap-0 p-0 outline-none">
        
        <SheetHeader className="p-6 border-b border-border/50 text-left bg-muted/20">
          <SheetTitle className="text-xl font-bold">Create Deliverable</SheetTitle>
          <SheetDescription className="text-sm mt-1.5">
            Add a new deliverable to the pipeline and assign it to a team member.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6">
          <form id="create-deliverable-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Title */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Title <span className="text-red-500">*</span>
              </label>
              <Input
                {...register('title')}
                placeholder="e.g. Enterprise Platform SOW"
                className={cn(errors.title && "border-red-500 focus-visible:ring-red-500")}
              />
              {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Type */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Type <span className="text-red-500">*</span>
                </label>
                <select 
                  {...register('type')}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="proposal">Proposal</option>
                  <option value="sow">Statement of Work (SOW)</option>
                  <option value="estimate">Estimate</option>
                  <option value="technical_assessment">Technical Assessment</option>
                  <option value="demo">Demo</option>
                  <option value="implementation_plan">Implementation Plan</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Priority <span className="text-red-500">*</span>
                </label>
                <select 
                  {...register('priority')}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5" /> Opportunity
              </label>
              <select 
                {...register('opportunityId')}
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Select an opportunity (Optional)</option>
                {opportunities?.map(opp => (
                  <option key={opp.id} value={opp.id}>{opp.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Assignee */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Owner <span className="text-red-500">*</span>
                </label>
                <Input
                  {...register('ownerName')}
                  placeholder="Owner name"
                  className={cn(errors.ownerName && "border-red-500 focus-visible:ring-red-500")}
                />
                {errors.ownerName && <p className="text-xs text-red-500">{errors.ownerName.message}</p>}
              </div>

              {/* Due Date */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Due Date <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  {...register('dueDate')}
                  className={cn(errors.dueDate && "border-red-500 focus-visible:ring-red-500")}
                />
                {errors.dueDate && <p className="text-xs text-red-500">{errors.dueDate.message}</p>}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <AlignLeft className="w-3.5 h-3.5" /> Description
              </label>
              <textarea
                {...register('description')}
                placeholder="Optional notes or context about this deliverable..."
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            </div>

          </form>
        </div>

        <div className="p-6 border-t border-border/50 bg-muted/10 flex justify-end gap-3 mt-auto shrink-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-deliverable-form" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Deliverable'}
          </Button>
        </div>

      </SheetContent>
    </Sheet>
  );
}
