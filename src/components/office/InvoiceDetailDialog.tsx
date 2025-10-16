import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Calendar, MapPin, Clock, Euro, User, Briefcase } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';

interface InvoiceDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string;
  employeeName: string;
  functionId: string;
  functionLabel: string;
  projectId: string;
  startDate: string;
  endDate: string;
}

interface TimesheetEntryDetail {
  id: string;
  date: string;
  location_name: string;
  hours: number;
  rate: number;
  subtotal: number;
}

const InvoiceDetailDialog = ({
  open,
  onOpenChange,
  employeeId,
  employeeName,
  functionId,
  functionLabel,
  projectId,
  startDate,
  endDate,
}: InvoiceDetailDialogProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<TimesheetEntryDetail[]>([]);

  useEffect(() => {
    if (open) {
      fetchInvoiceDetails();
    }
  }, [open, employeeId, functionId, projectId, startDate, endDate]);

  const fetchInvoiceDetails = async () => {
    setLoading(true);
    try {
      // Fetch locations for this project
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id, name')
        .eq('project_id', projectId);

      if (locationsError) throw locationsError;

      const locationIds = locations?.map(l => l.id) || [];
      const locationMap = new Map(locations?.map(l => [l.id, l.name]) || []);

      if (locationIds.length === 0) {
        setEntries([]);
        return;
      }

      // Fetch locked timesheets for the period
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select('id, date, location_id')
        .in('location_id', locationIds)
        .gte('date', startDate)
        .lte('date', endDate)
        .eq('status', 'LOCKED')
        .order('date');

      if (timesheetsError) throw timesheetsError;

      if (!timesheets || timesheets.length === 0) {
        setEntries([]);
        return;
      }

      const timesheetIds = timesheets.map(t => t.id);

      // Fetch timesheet entries for this employee and function
      const { data: timesheetEntries, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select(`
          id,
          timesheet_id,
          hours_decimal,
          staff:staff(zzp)
        `)
        .in('timesheet_id', timesheetIds)
        .eq('staff_id', employeeId)
        .eq('function_id', functionId);

      if (entriesError) throw entriesError;

      // Get rate for this employee
      const isZzp = timesheetEntries?.[0]?.staff?.zzp === 'true' || timesheetEntries?.[0]?.staff?.zzp === true;

      const { data: rate } = await supabase.rpc('get_hourly_rate', {
        p_function_id: functionId,
        p_is_zzp: isZzp,
        p_scope: 'PROJECT',
        p_scope_id: projectId,
      });

      const hourlyRate = rate || 0;

      // Create map of timesheet_id to timesheet
      const timesheetMap = new Map(timesheets.map(t => [t.id, t]));

      // Build entry details
      const detailEntries: TimesheetEntryDetail[] = (timesheetEntries || []).map(entry => {
        const timesheet = timesheetMap.get(entry.timesheet_id);
        const hours = entry.hours_decimal || 0;
        const subtotal = hours * hourlyRate;

        return {
          id: entry.id,
          date: timesheet?.date || '',
          location_name: locationMap.get(timesheet?.location_id || '') || 'Onbekend',
          hours,
          rate: hourlyRate,
          subtotal,
        };
      });

      // Sort by date
      detailEntries.sort((a, b) => a.date.localeCompare(b.date));

      setEntries(detailEntries);
    } catch (error: any) {
      console.error('Error fetching invoice details:', error);
      toast({
        title: 'Fout bij laden',
        description: error.message || 'Kon factuurdetails niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const formatDate = (dateStr: string): string => {
    try {
      return format(new Date(dateStr), 'EEEE d MMMM yyyy', { locale: nl });
    } catch {
      return dateStr;
    }
  };

  const totalHours = entries.reduce((sum, entry) => sum + entry.hours, 0);
  const totalCost = entries.reduce((sum, entry) => sum + entry.subtotal, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Factuurdetails - {employeeName}
          </DialogTitle>
          <DialogDescription>
            Gedetailleerd overzicht van gewerkte uren per dag
          </DialogDescription>
        </DialogHeader>

        {/* Employee Info Card */}
        <Card className="p-4 bg-muted/30">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <User className="h-3 w-3" />
                Medewerker
              </p>
              <p className="font-semibold">{employeeName}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                Functie
              </p>
              <p className="font-semibold">{functionLabel}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Periode
              </p>
              <p className="font-semibold">
                {format(new Date(startDate), 'd MMM', { locale: nl })} - {format(new Date(endDate), 'd MMM yyyy', { locale: nl })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Euro className="h-3 w-3" />
                Tarief/uur
              </p>
              <p className="font-semibold">{entries.length > 0 ? formatCurrency(entries[0].rate) : '-'}</p>
            </div>
          </div>
        </Card>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Entries Table */}
        {!loading && entries.length > 0 && (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Datum</TableHead>
                  <TableHead>Locatie</TableHead>
                  <TableHead className="text-right">Uren</TableHead>
                  <TableHead className="text-right">Tarief/uur</TableHead>
                  <TableHead className="text-right">Subtotaal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{formatDate(entry.date)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        {entry.location_name}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        {entry.hours.toFixed(2)}u
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.rate)}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(entry.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}

                {/* Totals Row */}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={2}>Totaal</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Clock className="h-3 w-3" />
                      {totalHours.toFixed(2)}u
                    </div>
                  </TableCell>
                  <TableCell></TableCell>
                  <TableCell className="text-right text-lg">
                    <div className="flex items-center justify-end gap-1">
                      <Euro className="h-4 w-4" />
                      {formatCurrency(totalCost)}
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}

        {/* Empty State */}
        {!loading && entries.length === 0 && (
          <Card className="p-8">
            <div className="text-center text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Geen uren gevonden voor deze medewerker in de geselecteerde periode</p>
            </div>
          </Card>
        )}

        {/* Summary Badge */}
        {!loading && entries.length > 0 && (
          <div className="flex justify-between items-center pt-2">
            <Badge variant="secondary" className="text-sm">
              {entries.length} dag{entries.length !== 1 ? 'en' : ''} gewerkt
            </Badge>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Totaal te factureren</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(totalCost)}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDetailDialog;
