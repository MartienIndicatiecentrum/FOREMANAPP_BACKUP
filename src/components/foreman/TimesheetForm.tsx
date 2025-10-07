import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Send, Loader2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface Location {
  id: string;
  name: string;
  project: { name: string; client: { name: string } };
}

interface Staff {
  id: string;
  full_name: string;
}

interface Function {
  id: string;
  code: string;
  label: string;
}

interface Machine {
  id: string;
  name: string;
  unit: string;
}

interface TimesheetEntry {
  staff_id: string;
  function_id: string;
  hours_decimal: number;
  break_minutes: number;
  notes: string;
}

interface MachineUsage {
  machine_id: string;
  qty_hours: number;
  qty_days: number;
  notes: string;
}

const TimesheetForm = ({ onSuccess }: { onSuccess: () => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [machineUsages, setMachineUsages] = useState<MachineUsage[]>([]);

  const [locations, setLocations] = useState<Location[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [functions, setFunctions] = useState<Function[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [locationsRes, staffRes, functionsRes, machinesRes] = await Promise.all([
        supabase.from('locations').select('id, name, project:projects(name, client:clients(name))').eq('active', true),
        supabase.from('staff').select('id, full_name').eq('active', true),
        supabase.from('functions').select('id, code, label'),
        supabase.from('machines').select('id, name, unit').eq('active', true),
      ]);

      if (locationsRes.data) setLocations(locationsRes.data as any);
      if (staffRes.data) setStaff(staffRes.data);
      if (functionsRes.data) setFunctions(functionsRes.data);
      if (machinesRes.data) setMachines(machinesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon gegevens niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addEntry = () => {
    setEntries([...entries, { staff_id: '', function_id: '', hours_decimal: 8, break_minutes: 30, notes: '' }]);
  };

  const updateEntry = (index: number, field: keyof TimesheetEntry, value: any) => {
    const newEntries = [...entries];
    newEntries[index] = { ...newEntries[index], [field]: value };
    setEntries(newEntries);
  };

  const removeEntry = (index: number) => {
    setEntries(entries.filter((_, i) => i !== index));
  };

  const addMachineUsage = () => {
    setMachineUsages([...machineUsages, { machine_id: '', qty_hours: 0, qty_days: 0, notes: '' }]);
  };

  const updateMachineUsage = (index: number, field: keyof MachineUsage, value: any) => {
    const newUsages = [...machineUsages];
    newUsages[index] = { ...newUsages[index], [field]: value };
    setMachineUsages(newUsages);
  };

  const removeMachineUsage = (index: number) => {
    setMachineUsages(machineUsages.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    if (!locationId) {
      toast({ title: 'Validatiefout', description: 'Selecteer een locatie', variant: 'destructive' });
      return false;
    }
    if (entries.length === 0) {
      toast({ title: 'Validatiefout', description: 'Voeg minimaal één medewerker toe', variant: 'destructive' });
      return false;
    }
    for (const entry of entries) {
      if (!entry.staff_id || !entry.function_id || entry.hours_decimal <= 0) {
        toast({ title: 'Validatiefout', description: 'Vul alle velden in voor medewerkers', variant: 'destructive' });
        return false;
      }
    }
    return true;
  };

  const handleSave = async (submit: boolean) => {
    if (!validateForm() || !user) return;

    setSaving(true);
    try {
      // Create or update timesheet
      const { data: timesheet, error: timesheetError } = await supabase
        .from('timesheets')
        .upsert({
          date,
          location_id: locationId,
          foreman_id: user.id,
          status: submit ? 'SUBMITTED' : 'DRAFT',
          notes,
          submitted_at: submit ? new Date().toISOString() : null,
        }, {
          onConflict: 'date,location_id',
        })
        .select()
        .single();

      if (timesheetError) throw timesheetError;

      // Delete existing entries and usages
      await supabase.from('timesheet_entries').delete().eq('timesheet_id', timesheet.id);
      await supabase.from('machine_usage').delete().eq('timesheet_id', timesheet.id);

      // Insert new entries
      if (entries.length > 0) {
        const { error: entriesError } = await supabase
          .from('timesheet_entries')
          .insert(entries.map(e => ({ ...e, timesheet_id: timesheet.id })));
        if (entriesError) throw entriesError;
      }

      // Insert machine usages
      if (machineUsages.length > 0) {
        const { error: machinesError } = await supabase
          .from('machine_usage')
          .insert(machineUsages.map(m => ({ ...m, timesheet_id: timesheet.id })));
        if (machinesError) throw machinesError;
      }

      toast({
        title: submit ? 'Dagstaat ingediend' : 'Dagstaat opgeslagen',
        description: submit ? 'De dagstaat is succesvol ingediend' : 'De dagstaat is opgeslagen als concept',
      });

      // Reset form
      setDate(new Date().toISOString().split('T')[0]);
      setLocationId('');
      setNotes('');
      setEntries([]);
      setMachineUsages([]);
      
      onSuccess();
    } catch (error: any) {
      console.error('Error saving timesheet:', error);
      toast({
        title: 'Fout bij opslaan',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date">Datum</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Locatie</Label>
          <Select value={locationId} onValueChange={setLocationId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecteer locatie" />
            </SelectTrigger>
            <SelectContent>
              {locations.map((loc) => (
                <SelectItem key={loc.id} value={loc.id}>
                  {loc.project.client.name} - {loc.project.name} - {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Medewerkers</h3>
          <Button type="button" size="sm" onClick={addEntry}>
            <Plus className="h-4 w-4 mr-2" />
            Toevoegen
          </Button>
        </div>

        <div className="space-y-3">
          {entries.map((entry, index) => (
            <Card key={index} className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Medewerker</Label>
                  <Select
                    value={entry.staff_id}
                    onValueChange={(value) => updateEntry(index, 'staff_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecteer" />
                    </SelectTrigger>
                    <SelectContent>
                      {staff.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Functie</Label>
                  <Select
                    value={entry.function_id}
                    onValueChange={(value) => updateEntry(index, 'function_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecteer" />
                    </SelectTrigger>
                    <SelectContent>
                      {functions.map((f) => (
                        <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Uren</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={entry.hours_decimal}
                      onChange={(e) => updateEntry(index, 'hours_decimal', parseFloat(e.target.value))}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeEntry(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Materieel</h3>
          <Button type="button" size="sm" variant="outline" onClick={addMachineUsage}>
            <Plus className="h-4 w-4 mr-2" />
            Toevoegen
          </Button>
        </div>

        <div className="space-y-3">
          {machineUsages.map((usage, index) => (
            <Card key={index} className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Machine</Label>
                  <Select
                    value={usage.machine_id}
                    onValueChange={(value) => updateMachineUsage(index, 'machine_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecteer" />
                    </SelectTrigger>
                    <SelectContent>
                      {machines.map((m) => (
                        <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Aantal uren</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    value={usage.qty_hours}
                    onChange={(e) => updateMachineUsage(index, 'qty_hours', parseFloat(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Aantal dagen</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      value={usage.qty_days}
                      onChange={(e) => updateMachineUsage(index, 'qty_days', parseFloat(e.target.value))}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeMachineUsage(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Opmerkingen</Label>
        <Textarea
          id="notes"
          placeholder="Bijzonderheden van de dag..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => handleSave(false)}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Opslaan als concept
        </Button>
        <Button
          type="button"
          onClick={() => handleSave(true)}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Send className="mr-2 h-4 w-4" />
          Indienen
        </Button>
      </div>
    </div>
  );
};

export default TimesheetForm;
