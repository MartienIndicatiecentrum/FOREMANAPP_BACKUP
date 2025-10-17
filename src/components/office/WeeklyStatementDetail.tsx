import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { generateWorkOrderFromWeeklyStatement } from '@/lib/api';
import {
  Loader2,
  Calendar,
  Users,
  Wrench,
  Euro,
  CheckCircle,
  Lock,
  AlertCircle,
  FileSignature,
} from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import NextStepNotification from '@/components/ui/next-step-notification';
import { useNavigate } from 'react-router-dom';

interface WeeklyStatementDetailProps {
  statementId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproved?: () => void;
}

interface Statement {
  id: string;
  week_number: number;
  year: number;
  week_start: string;
  week_end: string;
  status: 'DRAFT' | 'APPROVED' | 'SENT' | 'PAID';
  total_hours: number;
  total_staff_costs: number;
  total_machine_costs: number;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number | null;
  total_including_btw: number | null;
  project: {
    id: string;
    name: string;
    client: {
      name: string;
    };
  };
}

interface TimesheetEntry {
  id: string;
  staff: { full_name: string };
  function: { label: string };
  hours_decimal: number;
  rate_hour?: number;
  total_cost?: number;
}

interface MachineUsage {
  id: string;
  machine: { name: string };
  qty_hours: number;
  qty_days: number;
  rate_hour?: number;
  rate_day?: number;
  total_cost?: number;
}

interface Timesheet {
  id: string;
  date: string;
  location: {
    name: string;
  };
  timesheet_entries: TimesheetEntry[];
  machine_usage: MachineUsage[];
}

const WeeklyStatementDetail = ({
  statementId,
  open,
  onOpenChange,
  onApproved,
}: WeeklyStatementDetailProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [statement, setStatement] = useState<Statement | null>(null);
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [pin, setPin] = useState('');
  const [approving, setApproving] = useState(false);
  const [generatingWorkOrder, setGeneratingWorkOrder] = useState(false);
  const [showNextStepNotification, setShowNextStepNotification] = useState(false);

  useEffect(() => {
    if (open && statementId) {
      fetchStatementDetails();
    }
  }, [open, statementId]);

  const fetchStatementDetails = async () => {
    setLoading(true);
    try {
      // Fetch statement details WITHOUT nested joins first
      const { data: statementData, error: statementError } = await supabase
        .from('weekly_statements')
        .select(`
          id,
          week_number,
          year,
          week_start,
          week_end,
          status,
          total_hours,
          total_staff_costs,
          total_machine_costs,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          project_id
        `)
        .eq('id', statementId)
        .single();

      if (statementError) throw statementError;

      // Fetch project separately with client
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          client:clients(name)
        `)
        .eq('id', statementData.project_id)
        .single();

      if (projectError) throw projectError;

      // Combine the data
      const combinedStatement = {
        ...statementData,
        project: projectData,
      };

      setStatement(combinedStatement as Statement);

      // Fetch locations for this project to get location IDs
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id, name')
        .eq('project_id', statementData.project_id);

      if (locationsError) throw locationsError;

      const locationIds = locations?.map(l => l.id) || [];

      if (locationIds.length === 0) {
        setTimesheets([]);
        return;
      }

      // Fetch timesheets WITHOUT embedding to avoid FK ambiguity
      const { data: timesheetsData, error: timesheetsError } = await supabase
        .from('timesheets')
        .select('id, date, location_id')
        .in('location_id', locationIds)
        .eq('status', 'LOCKED')
        .gte('date', statementData.week_start)
        .lte('date', statementData.week_end)
        .order('date');

      if (timesheetsError) throw timesheetsError;

      if (!timesheetsData || timesheetsData.length === 0) {
        setTimesheets([]);
        return;
      }

      const timesheetIds = timesheetsData.map(t => t.id);

      // Fetch timesheet entries separately
      const { data: entries, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select('id, timesheet_id, hours_decimal, staff_id, function_id')
        .in('timesheet_id', timesheetIds);

      if (entriesError) throw entriesError;

      // Fetch machine usage separately
      const { data: machines, error: machinesError } = await supabase
        .from('machine_usage')
        .select('id, timesheet_id, qty_hours, qty_days, machine_id')
        .in('timesheet_id', timesheetIds);

      if (machinesError) throw machinesError;

      // Fetch staff data
      const staffIds = [...new Set(entries?.map(e => e.staff_id) || [])];
      const { data: staffData, error: staffError } = await supabase
        .from('staff')
        .select('id, full_name')
        .in('id', staffIds);

      if (staffError) throw staffError;

      // Fetch function data
      const functionIds = [...new Set(entries?.map(e => e.function_id) || [])];
      const { data: functionData, error: functionError } = await supabase
        .from('functions')
        .select('id, label')
        .in('id', functionIds);

      if (functionError) throw functionError;

      // Fetch machine data
      const machineIds = [...new Set(machines?.map(m => m.machine_id) || [])];
      const { data: machineData, error: machineError } = await supabase
        .from('machines')
        .select('id, name')
        .in('id', machineIds);

      if (machineError) throw machineError;

      // Create lookup maps
      const staffMap = new Map(staffData?.map(s => [s.id, s]) || []);
      const functionMap = new Map(functionData?.map(f => [f.id, f]) || []);
      const machineMap = new Map(machineData?.map(m => [m.id, m]) || []);
      const locationMap = new Map(locations?.map(l => [l.id, l]) || []);

      // Manually join the data
      const timesheetsWithData = timesheetsData.map(timesheet => {
        const timesheetEntries = entries?.filter(e => e.timesheet_id === timesheet.id) || [];
        const timesheetMachines = machines?.filter(m => m.timesheet_id === timesheet.id) || [];
        const location = locationMap.get(timesheet.location_id);

        return {
          id: timesheet.id,
          date: timesheet.date,
          location: {
            name: location?.name || 'Onbekend',
          },
          timesheet_entries: timesheetEntries.map(entry => ({
            id: entry.id,
            hours_decimal: entry.hours_decimal,
            staff: {
              full_name: staffMap.get(entry.staff_id)?.full_name || 'Onbekend',
            },
            function: {
              label: functionMap.get(entry.function_id)?.label || 'Onbekend',
            },
          })),
          machine_usage: timesheetMachines.map(machine => ({
            id: machine.id,
            qty_hours: machine.qty_hours,
            qty_days: machine.qty_days,
            machine: {
              name: machineMap.get(machine.machine_id)?.name || 'Onbekend',
            },
          })),
        };
      });

      setTimesheets(timesheetsWithData);
    } catch (err: any) {
      console.error('Error fetching statement details:', err);

      // Show detailed error message
      const errorMessage = err?.message || 'Kon details niet laden';
      const errorDetails = err?.details || '';
      const errorHint = err?.hint || '';

      console.error('Error details:', { errorMessage, errorDetails, errorHint });

      toast({
        title: 'Fout bij laden',
        description: `${errorMessage}${errorDetails ? ` - ${errorDetails}` : ''}${errorHint ? ` (${errorHint})` : ''}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const generateWorkOrder = async () => {
    if (!statement) return;

    setGeneratingWorkOrder(true);

    try {
      // Use the API function to generate work order
      const result = await generateWorkOrderFromWeeklyStatement({
        weeklyStatementId: statementId,
      });

      toast({
        title: 'Opdrachtbon aangemaakt',
        description: `Opdrachtbon ${result.workOrderNumber} is succesvol aangemaakt.`,
      });

      // Close dialog
      onOpenChange(false);

      // Navigate to office page with workorders tab active
      navigate('/office', { state: { activeTab: 'workorders' } });

      // Refresh the parent list if callback provided
      if (onApproved) {
        onApproved();
      }
    } catch (err: any) {
      console.error('Error generating work order:', err);
      toast({
        title: 'Fout bij aanmaken opdrachtbon',
        description: err.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    } finally {
      setGeneratingWorkOrder(false);
    }
  };

  const handleApprove = async () => {
    if (pin !== '1234') {
      toast({
        title: 'Ongeldige PIN',
        description: 'De ingevoerde PIN is incorrect',
        variant: 'destructive',
      });
      return;
    }

    setApproving(true);

    try {
      console.log('Starting approval for statement:', statementId);

      const { data, error } = await supabase
        .from('weekly_statements')
        .update({
          status: 'APPROVED',
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', statementId)
        .select()
        .single();

      console.log('Approval response:', { data, error });

      if (error) {
        console.error('Approval error:', error);
        throw error;
      }

      console.log('Statement approved successfully');

      toast({
        title: 'Afrekenstaat goedgekeurd',
        description: 'De afrekenstaat is succesvol goedgekeurd',
      });

      setPin('');

      // Call onApproved callback first
      if (onApproved) {
        console.log('Calling onApproved callback');
        onApproved();
      }

      // Close dialog
      onOpenChange(false);

      // Show next step notification after dialog closes
      setTimeout(() => {
        setShowNextStepNotification(true);
      }, 300);

    } catch (err: any) {
      console.error('Error approving statement:', err);

      const errorMessage = err?.message || 'Kon afrekenstaat niet goedkeuren';
      const errorDetails = err?.details || '';
      const errorHint = err?.hint || '';

      console.error('Error details:', { errorMessage, errorDetails, errorHint });

      toast({
        title: 'Fout bij goedkeuren',
        description: `${errorMessage}${errorDetails ? ` - ${errorDetails}` : ''}`,
        variant: 'destructive',
      });
    } finally {
      console.log('Setting approving to false');
      setApproving(false);
    }
  };

  const formatCurrency = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '€ 0,00';
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const getStatusBadge = (status: Statement['status']) => {
    switch (status) {
      case 'DRAFT':
        return <Badge className="bg-orange-500 text-white hover:bg-orange-600">Concept</Badge>;
      case 'APPROVED':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Goedgekeurd</Badge>;
      case 'SENT':
        return <Badge className="bg-blue-500 text-white hover:bg-blue-600">Verzonden</Badge>;
      case 'PAID':
        return <Badge className="bg-primary text-primary-foreground">Betaald</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {statement && (
              <>
                Week {statement.week_number} - {statement.year}
                {getStatusBadge(statement.status)}
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {statement && (
              <>
                {statement.project.client.name} - {statement.project.name}
                <br />
                {format(new Date(statement.week_start), 'd MMMM', { locale: nl })} -{' '}
                {format(new Date(statement.week_end), 'd MMMM yyyy', { locale: nl })}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : statement ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overzicht</TabsTrigger>
              <TabsTrigger value="timesheets">
                Dagstaten ({timesheets.length})
              </TabsTrigger>
              <TabsTrigger value="approve" disabled={statement.status !== 'DRAFT'}>
                Goedkeuren
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Overzicht */}
            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Samenvatting</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Totaal uren</p>
                      <p className="text-2xl font-bold">{statement.total_hours.toFixed(2)}u</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Personeelskosten</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(statement.total_staff_costs)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Materieelkosten</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(statement.total_machine_costs)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotaal</span>
                      <span className="font-semibold">{formatCurrency(statement.total_costs)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        BTW ({statement.btw_percentage}%)
                      </span>
                      <span className="font-semibold">{formatCurrency(statement.btw_amount)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t text-lg">
                      <span className="font-bold">Totaal incl. BTW</span>
                      <span className="font-bold text-primary">
                        {formatCurrency(statement.total_including_btw)}
                      </span>
                    </div>
                  </div>

                  {/* Generate Work Order Button for APPROVED statements */}
                  {statement.status === 'APPROVED' && (
                    <div className="pt-4 border-t">
                      <Button
                        onClick={generateWorkOrder}
                        disabled={generatingWorkOrder}
                        className="w-full"
                        size="lg"
                      >
                        {generatingWorkOrder ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Opdrachtbon aanmaken...
                          </>
                        ) : (
                          <>
                            <FileSignature className="mr-2 h-5 w-5" />
                            Genereer Opdrachtbon
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-muted-foreground text-center mt-2">
                        Een opdrachtbon wordt automatisch aangemaakt met de gegevens van deze afrekenstaat
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Dagstaten */}
            <TabsContent value="timesheets" className="space-y-4">
              {timesheets.length === 0 ? (
                <Card>
                  <CardContent className="py-12">
                    <div className="text-center text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                      <p>Geen dagstaten gevonden voor deze week</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                timesheets.map((timesheet) => (
                  <Card key={timesheet.id}>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
                        <span className="text-sm text-muted-foreground font-normal">
                          - {timesheet.location.name}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Medewerkers */}
                      {timesheet.timesheet_entries.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2 text-sm font-medium">
                            <Users className="h-4 w-4" />
                            Medewerkers ({timesheet.timesheet_entries.length})
                          </div>
                          <div className="space-y-1 pl-6">
                            {timesheet.timesheet_entries.map((entry) => (
                              <div key={entry.id} className="flex justify-between text-sm">
                                <span>
                                  {entry.staff.full_name} - {entry.function.label}
                                </span>
                                <span className="text-muted-foreground">
                                  {entry.hours_decimal.toFixed(2)}u
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Materieel */}
                      {timesheet.machine_usage.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2 text-sm font-medium">
                            <Wrench className="h-4 w-4" />
                            Materieel ({timesheet.machine_usage.length})
                          </div>
                          <div className="space-y-1 pl-6">
                            {timesheet.machine_usage.map((usage) => (
                              <div key={usage.id} className="flex justify-between text-sm">
                                <span>{usage.machine.name}</span>
                                <span className="text-muted-foreground">
                                  {usage.qty_hours > 0 && `${usage.qty_hours.toFixed(2)}u`}
                                  {usage.qty_hours > 0 && usage.qty_days > 0 && ' / '}
                                  {usage.qty_days > 0 && `${usage.qty_days.toFixed(2)}d`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            {/* Tab 3: Goedkeuren */}
            <TabsContent value="approve" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Lock className="h-5 w-5" />
                    Afrekenstaat goedkeuren
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground mb-2">
                      Voer de autorisatiecode in om deze afrekenstaat goed te keuren.
                    </p>
                    <p className="text-sm font-medium">
                      Na goedkeuring kan de afrekenstaat worden verzonden naar de klant.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pin">Autorisatiecode</Label>
                    <Input
                      id="pin"
                      type="password"
                      placeholder="Voer code in"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      maxLength={4}
                      className="text-center text-2xl tracking-widest"
                    />
                    <p className="text-xs text-muted-foreground">
                      Voer de 4-cijferige autorisatiecode in
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleApprove}
                      disabled={approving || pin.length !== 4}
                      className="flex-1"
                    >
                      {approving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Bezig met goedkeuren...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Goedkeuren
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={() => setPin('')}>
                      Wissen
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>

      {/* Next Step Notification */}
      <NextStepNotification
        show={showNextStepNotification}
        onClose={() => setShowNextStepNotification(false)}
        title="Afrekenstaat goedgekeurd!"
        message="De afrekenstaat is succesvol goedgekeurd. De volgende stap is het verzenden naar de klant (binnenkort beschikbaar)."
        storageKey="hide-weekly-statement-next-step"
      />
    </Dialog>
  );
};

export default WeeklyStatementDetail;
