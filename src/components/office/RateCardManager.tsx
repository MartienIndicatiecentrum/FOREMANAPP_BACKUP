import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Loader2, Euro } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface RateCard {
  id: string;
  scope: string;
  scope_id: string | null;
  function_id: string | null;
  machine_id: string | null;
  rate_hour: number | null;
  rate_day: number | null;
  functions?: { label: string };
  machines?: { name: string };
}

const RateCardManager = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rateCards, setRateCards] = useState<RateCard[]>([]);
  const [functions, setFunctions] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);

  // New rate form
  const [newScope, setNewScope] = useState('GLOBAL');
  const [newResourceType, setNewResourceType] = useState<'function' | 'machine'>('function');
  const [newResourceId, setNewResourceId] = useState('');
  const [newRateHour, setNewRateHour] = useState('');
  const [newRateDay, setNewRateDay] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ratesRes, functionsRes, machinesRes] = await Promise.all([
        supabase
          .from('v_rate_cards')
          .select('*, functions(label), machines(name)')
          .eq('scope', 'GLOBAL')
          .order('created_at', { ascending: false }),
        supabase.from('functions').select('*'),
        supabase.from('machines').select('*').eq('active', true),
      ]);

      if (ratesRes.data) setRateCards(ratesRes.data);
      if (functionsRes.data) setFunctions(functionsRes.data);
      if (machinesRes.data) setMachines(machinesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon tarieven niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddRate = async () => {
    if (!newResourceId || (!newRateHour && !newRateDay)) {
      toast({
        title: 'Validatiefout',
        description: 'Vul alle verplichte velden in',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const rateData: any = {
        scope: newScope as 'GLOBAL' | 'CLIENT' | 'PROJECT',
        scope_id: null,
        function_id: newResourceType === 'function' ? newResourceId : null,
        machine_id: newResourceType === 'machine' ? newResourceId : null,
        rate_hour: newRateHour ? parseFloat(newRateHour) : null,
        rate_day: newRateDay ? parseFloat(newRateDay) : null,
      };

      const { error } = await supabase.from('v_rate_cards').insert(rateData);

      if (error) throw error;

      toast({
        title: 'Tarief toegevoegd',
        description: 'Het tarief is succesvol toegevoegd',
      });

      // Reset form
      setNewResourceId('');
      setNewRateHour('');
      setNewRateDay('');

      // Refresh data
      fetchData();
    } catch (error: any) {
      console.error('Error adding rate:', error);
      toast({
        title: 'Fout bij toevoegen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRate = async (id: string) => {
    try {
      const { error } = await supabase.from('v_rate_cards').delete().eq('id', id);

      if (error) throw error;

      toast({
        title: 'Tarief verwijderd',
        description: 'Het tarief is succesvol verwijderd',
      });

      fetchData();
    } catch (error: any) {
      console.error('Error deleting rate:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-4 bg-muted/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Nieuw Tarief Toevoegen
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={newResourceType} onValueChange={(v: any) => {
              setNewResourceType(v);
              setNewResourceId('');
            }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="function">Functie</SelectItem>
                <SelectItem value="machine">Materieel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{newResourceType === 'function' ? 'Functie' : 'Materieel'}</Label>
            <Select value={newResourceId} onValueChange={setNewResourceId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecteer" />
              </SelectTrigger>
              <SelectContent>
                {newResourceType === 'function'
                  ? functions.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))
                  : machines.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Uurtarief (€)</Label>
            <div className="relative">
              <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                step="0.01"
                min="0"
                value={newRateHour}
                onChange={(e) => setNewRateHour(e.target.value)}
                className="pl-9"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Dagtarief (€)</Label>
            <div className="relative">
              <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                step="0.01"
                min="0"
                value={newRateDay}
                onChange={(e) => setNewRateDay(e.target.value)}
                className="pl-9"
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        <Button onClick={handleAddRate} disabled={saving} className="mt-4">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Tarief Toevoegen
        </Button>
      </Card>

      <div>
        <h3 className="font-semibold mb-4">Globale Tarieven</h3>
        {rateCards.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Nog geen tarieven ingesteld
          </p>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Naam</TableHead>
                  <TableHead>Uurtarief</TableHead>
                  <TableHead>Dagtarief</TableHead>
                  <TableHead className="w-[100px]">Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rateCards.map((rate) => (
                  <TableRow key={rate.id}>
                    <TableCell>
                      {rate.function_id ? 'Functie' : 'Materieel'}
                    </TableCell>
                    <TableCell className="font-medium">
                      {rate.functions?.label || rate.machines?.name}
                    </TableCell>
                    <TableCell>
                      {rate.rate_hour ? `€ ${rate.rate_hour.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell>
                      {rate.rate_day ? `€ ${rate.rate_day.toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteRate(rate.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RateCardManager;
