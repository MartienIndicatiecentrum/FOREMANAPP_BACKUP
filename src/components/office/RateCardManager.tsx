import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Loader2, Euro, Building2, User } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface RateCard {
  id: string;
  scope: string;
  scope_id: string | null;
  function_id: string | null;
  machine_id: string | null;
  rate_hour: number | null;
  rate_day: number | null;
  is_zzp_rate: boolean;
  function_name?: string;
  scope_name?: string;
}

const RateCardManager = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rateCards, setRateCards] = useState<RateCard[]>([]);
  const [functions, setFunctions] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);

  // New rate form
  const [newResourceType, setNewResourceType] = useState<'function' | 'machine'>('function');
  const [newResourceId, setNewResourceId] = useState('');
  const [newRateHour, setNewRateHour] = useState('');
  const [newRateDay, setNewRateDay] = useState('');
  const [newIsZzpRate, setNewIsZzpRate] = useState(false);

  // Function selection mode: 'custom' or 'select'
  const [functionMode, setFunctionMode] = useState<'custom' | 'select'>('custom');
  const [customFunctionName, setCustomFunctionName] = useState('');

  // New function dialog
  const [showFunctionDialog, setShowFunctionDialog] = useState(false);
  const [newFunctionCode, setNewFunctionCode] = useState('');
  const [newFunctionLabel, setNewFunctionLabel] = useState('');
  const [newFunctionDescription, setNewFunctionDescription] = useState('');
  const [savingFunction, setSavingFunction] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log('🔄 Starting data fetch...');

      const [ratesRes, functionsRes, machinesRes] = await Promise.all([
        supabase
          .from('v_current_rates')  // Use public schema (default)
          .select('*')
          .eq('scope', 'GLOBAL')
          .order('function_name', { ascending: true })
          .order('is_zzp_rate', { ascending: true }),
        supabase.from('functions').select('*').order('label', { ascending: true }),
        supabase.from('machines').select('*').order('name', { ascending: true }),
      ]);

      console.log('📦 Raw responses:', {
        rates: ratesRes,
        functions: functionsRes,
        machines: machinesRes,
      });

      // Handle errors individually, don't crash the whole function
      if (ratesRes.error) {
        console.error('❌ Rates error:', ratesRes.error);
        // Don't throw - continue loading functions and machines
        toast({
          title: 'Waarschuwing',
          description: 'Kon tarieven niet laden, maar functies worden geladen',
          variant: 'default',
        });
      } else if (ratesRes.data) {
        setRateCards(ratesRes.data);
      }

      if (functionsRes.error) {
        console.error('❌ Functions error:', functionsRes.error);
        toast({
          title: 'Fout bij laden functies',
          description: functionsRes.error.message,
          variant: 'destructive',
        });
      } else if (functionsRes.data) {
        console.log('✅ Setting functions state with:', functionsRes.data);
        setFunctions(functionsRes.data);
      }

      if (machinesRes.error) {
        console.error('❌ Machines error:', machinesRes.error);
      } else if (machinesRes.data) {
        setMachines(machinesRes.data);
      }

      // Debug logging
      console.log('📊 Final state - Functions:', functionsRes.data?.length || 0);
      console.log('📊 Final state - Machines:', machinesRes.data?.length || 0);
    } catch (error) {
      console.error('❌ Error fetching data:', error);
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
    // Validation: check if we have either a custom function name or a selected function/machine
    const hasFunction = newResourceType === 'function' && (functionMode === 'custom' ? customFunctionName : newResourceId);
    const hasMachine = newResourceType === 'machine' && newResourceId;

    if ((!hasFunction && !hasMachine) || (!newRateHour && !newRateDay)) {
      toast({
        title: 'Validatiefout',
        description: 'Vul alle verplichte velden in',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      let functionId = newResourceType === 'machine' ? null : newResourceId;

      // If custom function mode, create the function first
      if (newResourceType === 'function' && functionMode === 'custom' && customFunctionName) {
        const functionCode = customFunctionName.toUpperCase().replace(/\s+/g, '_');

        // Check if function already exists
        const { data: existingFunction } = await supabase
          .from('functions')
          .select('id')
          .eq('code', functionCode)
          .single();

        if (existingFunction) {
          functionId = existingFunction.id;
        } else {
          // Create new function
          const { data: newFunction, error: funcError } = await supabase
            .from('functions')
            .insert({
              code: functionCode,
              label: customFunctionName,
              description: `Aangepaste functie: ${customFunctionName}`,
            })
            .select()
            .single();

          if (funcError) throw funcError;
          functionId = newFunction.id;

          // Refresh functions list
          const functionsRes = await supabase.from('functions').select('*').order('label', { ascending: true });
          if (functionsRes.data) setFunctions(functionsRes.data);
        }
      }

      const rateData: any = {
        scope: 'GLOBAL',
        scope_id: null,
        function_id: newResourceType === 'function' ? functionId : null,
        machine_id: newResourceType === 'machine' ? newResourceId : null,
        rate_hour: newRateHour ? parseFloat(newRateHour) : null,
        rate_day: newRateDay ? parseFloat(newRateDay) : null,
        is_zzp_rate: newIsZzpRate,
        valid_from: new Date().toISOString().split('T')[0],
      };

      const { error } = await supabase
        .from('rate_cards')  // Use public schema
        .insert(rateData);

      if (error) throw error;

      toast({
        title: 'Tarief toegevoegd',
        description: `${newIsZzpRate ? 'ZZP' : 'Regulier'} tarief succesvol toegevoegd`,
      });

      // Reset form
      setNewResourceId('');
      setCustomFunctionName('');
      setNewRateHour('');
      setNewRateDay('');
      setNewIsZzpRate(false);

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
      const { error } = await supabase
        .from('rate_cards')  // Use public schema
        .delete()
        .eq('id', id);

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

  const handleAddFunction = async () => {
    if (!newFunctionCode || !newFunctionLabel) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal de code en label in',
        variant: 'destructive',
      });
      return;
    }

    setSavingFunction(true);
    try {
      const { data, error } = await supabase
        .from('functions')
        .insert({
          code: newFunctionCode.toUpperCase().replace(/\s+/g, '_'),
          label: newFunctionLabel,
          description: newFunctionDescription || newFunctionLabel,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Functie toegevoegd',
        description: `Functie "${newFunctionLabel}" is succesvol toegevoegd`,
      });

      // Reset form
      setNewFunctionCode('');
      setNewFunctionLabel('');
      setNewFunctionDescription('');
      setShowFunctionDialog(false);

      // Refresh functions and auto-select the new one
      const functionsRes = await supabase.from('functions').select('*').order('label', { ascending: true });
      if (functionsRes.data) {
        setFunctions(functionsRes.data);
        if (data?.id) {
          setNewResourceId(data.id);
        }
      }
    } catch (error: any) {
      console.error('Error adding function:', error);
      toast({
        title: 'Fout bij toevoegen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSavingFunction(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const regularRates = rateCards.filter((r) => !r.is_zzp_rate);
  const zzpRates = rateCards.filter((r) => r.is_zzp_rate);

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
        <h3 className="font-semibold mb-4 flex items-center gap-2 text-lg">
          <Plus className="h-5 w-5" />
          Nieuw Tarief Toevoegen
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select
              value={newResourceType}
              onValueChange={(v: any) => {
                setNewResourceType(v);
                setNewResourceId('');
              }}
            >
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

            {/* Function selection mode (only for functions) */}
            {newResourceType === 'function' && (
              <RadioGroup
                value={functionMode}
                onValueChange={(value: 'custom' | 'select') => {
                  setFunctionMode(value);
                  setNewResourceId('');
                  setCustomFunctionName('');
                  console.log('🔄 Function mode changed to:', value);
                  console.log('Available functions:', functions.length);
                }}
                className="mb-2"
              >
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="custom" id="custom-mode" />
                    <Label htmlFor="custom-mode" className="font-normal cursor-pointer">
                      Vrije tekst
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="select" id="select-mode" />
                    <Label htmlFor="select-mode" className="font-normal cursor-pointer">
                      Selecteer uit lijst ({functions.length} beschikbaar)
                    </Label>
                  </div>
                </div>
              </RadioGroup>
            )}

            {/* Custom function text input */}
            {newResourceType === 'function' && functionMode === 'custom' ? (
              <Input
                placeholder="Typ een functie naam..."
                value={customFunctionName}
                onChange={(e) => setCustomFunctionName(e.target.value)}
                className="w-full"
              />
            ) : (
              /* Dropdown for function/machine selection */
              <div className="flex gap-2">
                <Select value={newResourceId} onValueChange={setNewResourceId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Selecteer" />
                  </SelectTrigger>
                  <SelectContent>
                    {newResourceType === 'function' &&
                      functions.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.label}
                        </SelectItem>
                      ))}
                    {newResourceType === 'machine' &&
                      machines.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Uurtarief (EUR)</Label>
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
            <Label>Dagtarief (EUR)</Label>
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

          <div className="space-y-2">
            <Label className="text-transparent select-none">ZZP</Label>
            <div className="flex items-center space-x-2 h-10">
              <Checkbox
                id="is-zzp-rate"
                checked={newIsZzpRate}
                onCheckedChange={(checked) => setNewIsZzpRate(!!checked)}
                className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
              />
              <label
                htmlFor="is-zzp-rate"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex items-center gap-1.5"
              >
                <Building2 className="h-4 w-4 text-blue-600" />
                ZZP-tarief
              </label>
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
        <h3 className="font-semibold mb-4 text-lg">Globale Tarieven</h3>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="all">Alle ({rateCards.length})</TabsTrigger>
            <TabsTrigger value="regular">
              <User className="h-4 w-4 mr-1" />
              Regulier ({regularRates.length})
            </TabsTrigger>
            <TabsTrigger value="zzp">
              <Building2 className="h-4 w-4 mr-1" />
              ZZP ({zzpRates.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            <RateCardTable rates={rateCards} onDelete={handleDeleteRate} />
          </TabsContent>

          <TabsContent value="regular">
            <RateCardTable rates={regularRates} onDelete={handleDeleteRate} />
          </TabsContent>

          <TabsContent value="zzp">
            <RateCardTable rates={zzpRates} onDelete={handleDeleteRate} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// Separate component for the rate card table
const RateCardTable = ({
  rates,
  onDelete,
}: {
  rates: RateCard[];
  onDelete: (id: string) => void;
}) => {
  if (rates.length === 0) {
    return (
      <Card className="p-8">
        <p className="text-center text-muted-foreground">Nog geen tarieven ingesteld</p>
      </Card>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Functie/Materieel</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Uurtarief</TableHead>
            <TableHead>Dagtarief</TableHead>
            <TableHead className="w-[100px]">Acties</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rates.map((rate) => (
            <TableRow key={rate.id}>
              <TableCell className="font-medium">{rate.function_name}</TableCell>
              <TableCell>
                {rate.is_zzp_rate ? (
                  <Badge variant="outline" className="gap-1">
                    <Building2 className="h-3 w-3" />
                    ZZP
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1">
                    <User className="h-3 w-3" />
                    Regulier
                  </Badge>
                )}
              </TableCell>
              <TableCell className="font-mono">
                {rate.rate_hour ? `EUR ${rate.rate_hour.toFixed(2)}` : '-'}
              </TableCell>
              <TableCell className="font-mono">
                {rate.rate_day ? `EUR ${rate.rate_day.toFixed(2)}` : '-'}
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" onClick={() => onDelete(rate.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default RateCardManager;
