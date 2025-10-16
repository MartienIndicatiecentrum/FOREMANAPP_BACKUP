import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User, Calendar, FileText, Plus } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getWeek, getYear, startOfWeek, endOfWeek, format, startOfMonth, endOfMonth } from 'date-fns';
import { nl } from 'date-fns/locale';
import { Input } from '@/components/ui/input';

interface ZzpStaff {
  id: string;
  full_name: string;
  email: string | null;
  zzp_company_name: string | null;
  zzp_kvk: string | null;
  zzp_btw: string | null;
  zzp_iban: string | null;
}

interface ZzpTimeEntry {
  function_id: string;
  function_label: string;
  total_hours: number;
  hourly_rate: number;
  total_cost: number;
}

const ZzpInvoiceGenerator = ({ onSuccess }: { onSuccess?: () => void }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [zzpStaff, setZzpStaff] = useState<ZzpStaff[]>([]);
  const [timeEntries, setTimeEntries] = useState<ZzpTimeEntry[]>([]);

  // Filters
  const [selectedStaff, setSelectedStaff] = useState('');
  const [periodType, setPeriodType] = useState<'week' | 'month'>('week');
  const [year, setYear] = useState(getYear(new Date()).toString());
  const [weekNumber, setWeekNumber] = useState(getWeek(new Date(), { locale: nl }).toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString());
  const [btwPercentage, setBtwPercentage] = useState('21');

  useEffect(() => {
    fetchZzpStaff();
  }, []);

  const fetchZzpStaff = async () => {
    setLoadingStaff(true);
    try {
      const { data, error } = await supabase
        .from('staff')
        .select('id, full_name, email, zzp_company_name, zzp_kvk, zzp_btw, zzp_iban')
        .or('zzp.eq.true,zzp.eq.\'true\'')
        .eq('active', true)
        .order('full_name');

      if (error) throw error;
      setZzpStaff(data || []);
    } catch (error: any) {
      console.error('Error fetching ZZP staff:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon ZZP medewerkers niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoadingStaff(false);
    }
  };

  const calculatePeriodDates = () => {
    const yearNum = parseInt(year);

    if (periodType === 'week') {
      const weekNum = parseInt(weekNumber);
      const jan4 = new Date(yearNum, 0, 4);
      const daysFromWeek1 = (weekNum - 1) * 7;
      const week1Monday = startOfWeek(jan4, { weekStartsOn: 1, locale: nl });
      const targetMonday = new Date(week1Monday);
      targetMonday.setDate(week1Monday.getDate() + daysFromWeek1);
      const targetSunday = new Date(targetMonday);
      targetSunday.setDate(targetMonday.getDate() + 6);

      return {
        start: format(targetMonday, 'yyyy-MM-dd'),
        end: format(targetSunday, 'yyyy-MM-dd'),
      };
    } else {
      const monthNum = parseInt(month);
      const monthStart = startOfMonth(new Date(yearNum, monthNum - 1, 1));
      const monthEnd = endOfMonth(new Date(yearNum, monthNum - 1, 1));

      return {
        start: format(monthStart, 'yyyy-MM-dd'),
        end: format(monthEnd, 'yyyy-MM-dd'),
      };
    }
  };

  const handlePreview = async () => {
    if (!selectedStaff) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een ZZP medewerker',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    setTimeEntries([]);

    try {
      const { start, end } = calculatePeriodDates();

      // Fetch locked timesheets for the period
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select('id, date, location_id')
        .gte('date', start)
        .lte('date', end)
        .eq('status', 'LOCKED');

      if (timesheetsError) throw timesheetsError;

      if (!timesheets || timesheets.length === 0) {
        toast({
          title: 'Geen goedgekeurde dagstaten',
          description: `Er zijn geen goedgekeurde dagstaten voor de geselecteerde periode`,
          variant: 'destructive',
        });
        return;
      }

      const timesheetIds = timesheets.map(t => t.id);

      // Fetch timesheet entries for this ZZP worker
      const { data: entries, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select(`
          id,
          timesheet_id,
          staff_id,
          function_id,
          hours_decimal,
          function:functions(label)
        `)
        .in('timesheet_id', timesheetIds)
        .eq('staff_id', selectedStaff);

      if (entriesError) throw entriesError;

      if (!entries || entries.length === 0) {
        toast({
          title: 'Geen uren gevonden',
          description: 'Deze ZZP medewerker heeft geen uren gewerkt in de geselecteerde periode',
          variant: 'destructive',
        });
        return;
      }

      // Group entries by function
      const groupedData = new Map<string, ZzpTimeEntry>();

      for (const entry of entries) {
        const key = entry.function_id;

        if (!groupedData.has(key)) {
          // Fetch hourly rate
          const { data: rate } = await supabase.rpc('get_hourly_rate', {
            p_function_id: entry.function_id,
            p_is_zzp: true,
            p_scope: 'GLOBAL',
            p_scope_id: null,
          });

          groupedData.set(key, {
            function_id: entry.function_id,
            function_label: entry.function?.label || 'Onbekend',
            total_hours: 0,
            hourly_rate: rate || 0,
            total_cost: 0,
          });
        }

        const existingEntry = groupedData.get(key)!;
        existingEntry.total_hours += entry.hours_decimal || 0;
        existingEntry.total_cost = existingEntry.total_hours * existingEntry.hourly_rate;
      }

      const resultData = Array.from(groupedData.values());

      if (resultData.length === 0) {
        toast({
          title: 'Geen gegevens',
          description: 'Er zijn geen factureerbare uren gevonden',
          variant: 'destructive',
        });
      }

      setTimeEntries(resultData);
    } catch (error: any) {
      console.error('Error generating preview:', error);
      toast({
        title: 'Fout bij preview',
        description: error.message || 'Kon preview niet genereren',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = async () => {
    if (!selectedStaff || timeEntries.length === 0) {
      toast({
        title: 'Validatiefout',
        description: 'Genereer eerst een preview',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const { start, end } = calculatePeriodDates();
      const staff = zzpStaff.find(s => s.id === selectedStaff);

      if (!staff) {
        throw new Error('Medewerker niet gevonden');
      }

      // Calculate totals
      const subtotal = timeEntries.reduce((sum, e) => sum + e.total_cost, 0);
      const btwAmount = (subtotal * parseFloat(btwPercentage)) / 100;
      const total = subtotal + btwAmount;

      // Generate invoice number
      const { data: invoiceNumber, error: invoiceNumberError } = await supabase
        .rpc('generate_invoice_number');

      if (invoiceNumberError) throw invoiceNumberError;

      // Create line items
      const lineItems = timeEntries.map(entry => ({
        description: entry.function_label,
        quantity: entry.total_hours,
        unit_price: entry.hourly_rate,
        amount: entry.total_cost,
      }));

      // Create staff snapshot
      const staffSnapshot = {
        name: staff.full_name,
        company: staff.zzp_company_name,
        kvk: staff.zzp_kvk,
        btw: staff.zzp_btw,
        iban: staff.zzp_iban,
      };

      // Get current user for created_by
      const { data: { user } } = await supabase.auth.getUser();

      // Insert invoice through the view (writable via INSTEAD OF trigger)
      const { error: insertError } = await supabase
        .from('v_zzp_invoices')
        .insert({
          staff_id: selectedStaff,
          invoice_number: invoiceNumber,
          invoice_date: new Date().toISOString().split('T')[0],
          period_start: start,
          period_end: end,
          subtotal,
          btw_percentage: parseFloat(btwPercentage),
          btw_amount: btwAmount,
          total,
          status: 'DRAFT',
          line_items: lineItems,
          staff_snapshot: staffSnapshot,
          created_by: user?.id,
        });

      if (insertError) throw insertError;

      toast({
        title: 'Factuur aangemaakt',
        description: `Factuur ${invoiceNumber} is succesvol aangemaakt`,
      });

      // Reset form
      setTimeEntries([]);
      setSelectedStaff('');

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Error creating invoice:', error);
      toast({
        title: 'Fout bij aanmaken',
        description: error.message || 'Kon factuur niet aanmaken',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    return timeEntries.reduce(
      (acc, entry) => ({
        hours: acc.hours + entry.total_hours,
        cost: acc.cost + entry.total_cost,
      }),
      { hours: 0, cost: 0 }
    );
  };

  const totals = calculateTotals();
  const subtotal = totals.cost;
  const btwAmount = (subtotal * parseFloat(btwPercentage)) / 100;
  const grandTotal = subtotal + btwAmount;

  const currentYear = getYear(new Date());
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  const weeks = Array.from({ length: 53 }, (_, i) => i + 1);
  const months = [
    { value: '1', label: 'Januari' },
    { value: '2', label: 'Februari' },
    { value: '3', label: 'Maart' },
    { value: '4', label: 'April' },
    { value: '5', label: 'Mei' },
    { value: '6', label: 'Juni' },
    { value: '7', label: 'Juli' },
    { value: '8', label: 'Augustus' },
    { value: '9', label: 'September' },
    { value: '10', label: 'Oktober' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ];

  if (loadingStaff) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="p-4 bg-muted/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Genereer ZZP Factuur
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="space-y-2">
            <Label htmlFor="zzp-staff">
              <User className="inline h-4 w-4 mr-1" />
              ZZP Medewerker
            </Label>
            <Select value={selectedStaff} onValueChange={setSelectedStaff}>
              <SelectTrigger id="zzp-staff">
                <SelectValue placeholder="Selecteer ZZP'er" />
              </SelectTrigger>
              <SelectContent>
                {zzpStaff.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.zzp_company_name || staff.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="periodType">
              <Calendar className="inline h-4 w-4 mr-1" />
              Periode Type
            </Label>
            <Select value={periodType} onValueChange={(v: 'week' | 'month') => setPeriodType(v)}>
              <SelectTrigger id="periodType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Per Week</SelectItem>
                <SelectItem value="month">Per Maand</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="year">Jaar</Label>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger id="year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y.toString()}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {periodType === 'week' ? (
            <div className="space-y-2">
              <Label htmlFor="week">Weeknummer</Label>
              <Select value={weekNumber} onValueChange={setWeekNumber}>
                <SelectTrigger id="week">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {weeks.map((w) => (
                    <SelectItem key={w} value={w.toString()}>
                      Week {w}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="month">Maand</Label>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger id="month">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="btw">BTW %</Label>
            <Input
              id="btw"
              type="number"
              value={btwPercentage}
              onChange={(e) => setBtwPercentage(e.target.value)}
              min="0"
              max="100"
              step="0.01"
            />
          </div>
        </div>

        <Button onClick={handlePreview} disabled={loading} className="mt-4">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <FileText className="mr-2 h-4 w-4" />
          Preview Genereren
        </Button>
      </Card>

      {/* Preview Table */}
      {timeEntries.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold mb-4">Factuur Preview</h3>

          <div className="border rounded-lg overflow-hidden mb-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Functie</TableHead>
                  <TableHead className="text-right">Uren</TableHead>
                  <TableHead className="text-right">Tarief/uur</TableHead>
                  <TableHead className="text-right">Totaal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {timeEntries.map((entry, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{entry.function_label}</TableCell>
                    <TableCell className="text-right">{entry.total_hours.toFixed(2)}u</TableCell>
                    <TableCell className="text-right">€ {entry.hourly_rate.toFixed(2)}</TableCell>
                    <TableCell className="text-right">€ {entry.total_cost.toFixed(2)}</TableCell>
                  </TableRow>
                ))}

                {/* Totals */}
                <TableRow className="bg-muted/50">
                  <TableCell colSpan={3} className="text-right font-medium">
                    Subtotaal
                  </TableCell>
                  <TableCell className="text-right font-semibold">€ {subtotal.toFixed(2)}</TableCell>
                </TableRow>
                <TableRow className="bg-muted/50">
                  <TableCell colSpan={3} className="text-right font-medium">
                    BTW ({btwPercentage}%)
                  </TableCell>
                  <TableCell className="text-right font-semibold">€ {btwAmount.toFixed(2)}</TableCell>
                </TableRow>
                <TableRow className="bg-muted font-bold">
                  <TableCell colSpan={3} className="text-right">
                    Totaal incl. BTW
                  </TableCell>
                  <TableCell className="text-right text-lg">€ {grandTotal.toFixed(2)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleCreateInvoice} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Plus className="mr-2 h-4 w-4" />
              Factuur Aanmaken
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default ZzpInvoiceGenerator;
