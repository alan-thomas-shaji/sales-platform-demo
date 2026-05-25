import { useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { opportunitiesApi } from '@/api';
import { queryKeys } from '@/hooks/useQueries';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { OpportunityStage } from '@/types';

// The 9 extended stages
const OPPORTUNITY_STAGES: { id: OpportunityStage; title: string }[] = [
  { id: 'qualified_opportunity', title: 'Qualified Opportunity' },
  { id: 'discovery', title: 'Discovery' },
  { id: 'solutioning', title: 'Solutioning' },
  { id: 'proposal_drafting', title: 'Proposal Drafting' },
  { id: 'proposal_sent', title: 'Proposal Sent' },
  { id: 'negotiation', title: 'Negotiation' },
  { id: 'closed_won', title: 'Closed Won' },
  { id: 'closed_lost', title: 'Closed Lost' },
  { id: 'delivery_handoff', title: 'Delivery Handoff' },
];

interface AddOpportunityModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddOpportunityModal({ open, onOpenChange }: AddOpportunityModalProps) {
  const qc = useQueryClient();
  const { mutateAsync: createOpportunity, isPending } = useMutation({
    mutationFn: opportunitiesApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.opportunities.lists() });
    }
  });

  const [name, setName] = useState('');
  const [stage, setStage] = useState<OpportunityStage>('qualified_opportunity');
  const [amount, setAmount] = useState('');
  const [probability, setProbability] = useState('50');
  const [expectedCloseDate, setExpectedCloseDate] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createOpportunity({
        name,
        stage,
        amount: amount ? Number(amount) : 0,
        probability: probability ? Number(probability) : 50,
        expectedCloseDate: expectedCloseDate || undefined,
        accountId: '', // Left blank for now as we don't have a complex account selector in this modal
        accountName: '',
        ownerId: '',
      } as any);
      
      toast.success('Opportunity created successfully');
      onOpenChange(false);
      
      // Reset form
      setName('');
      setStage('qualified_opportunity');
      setAmount('');
      setProbability('50');
      setExpectedCloseDate('');
    } catch (err: any) {
      console.error(err);
      const message = err?.response?.data?.detail?.[0]?.msg || err?.message || 'Failed to create opportunity';
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Opportunity</DialogTitle>
          <DialogDescription>
            Create a new deal to track in the pipeline.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Deal Name *</Label>
            <Input id="name" required placeholder="e.g. Acme Corp Migration" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount ($)</Label>
              <Input id="amount" type="number" min="0" value={amount} onChange={e => setAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="probability">Probability (%)</Label>
              <Input id="probability" type="number" min="0" max="100" value={probability} onChange={e => setProbability(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Stage</Label>
              <Select value={stage} onValueChange={(val) => setStage(val as OpportunityStage)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select stage" />
                </SelectTrigger>
                <SelectContent>
                  {OPPORTUNITY_STAGES.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expectedCloseDate">Expected Close</Label>
              <Input id="expectedCloseDate" type="date" value={expectedCloseDate} onChange={e => setExpectedCloseDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : 'Save Deal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
