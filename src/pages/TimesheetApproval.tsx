import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, LogOut, Calendar, User, Clock, CheckCircle, XCircle, Loader2, FileSignature, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';

interface TimesheetEntry {
  id: string;
  staff_id: string;
  function_id: string;
  regular_hours: number;
  overtime_hours: number;
  notes: string;
  staff: {
    full_name: string;
  };
  functions: {
    label: string;
  };
}

interface Timesheet {
  id: string;
  date: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  notes: string;
  submitted_at: string | null;
  foreman_id: string;
  location_id: string;
  staff: {
    full_name: string;
  };
  locations: {
    name: string;
    address: string;
    projects: {
      id: string;
      name: string;
      clients: {
        name: string;
      };
    };
  };
  timesheet_entries: TimesheetEntry[];
}

const TimesheetApproval = () => {
  const { signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [timesheet, setTimesheet] = useState<Timesheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    if (id) {
      fetchTimesheet(id);
    }
  }, [id]);

  const fetchTimesheet = async (timesheetId: string) => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          submitted_at,
          foreman_id,
          location_id,
          staff:foreman_id(full_name),
          locations(
            name,
            address,
            projects(
              id,
              name,
              clients(name)
            )
          ),
          timesheet_entries(
            id,
            staff_id,
            function_id,
            regular_hours,
            overtime_hours,
            notes,
            staff(full_name),
            functions(label)
          )
        `)
        .eq('id', timesheetId)
        .single();

      if (fetchError) throw fetchError;
      if (!data) throw new Error('Dagstaat niet gevonden');

      setTimesheet(data as any);
    } catch (err: any) {
      console.error('Error fetching timesheet:', err);
      setError(err.message || 'Kon dagstaat niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon dagstaat niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const approveAndCreateWorkOrder = async () => {
    if (!timesheet) return;

    setApproving(true);

    try {
      // Step 1: Update timesheet status to APPROVED
      const { error: updateError } = await supabase
        .from('timesheets')
        .update({
          status: 'APPROVED',
          approved_at: new Date().toISOString()
        })
        .eq('id', timesheet.id);

      if (updateError) throw updateError;

      // Step 2: Check if weekly statement exists for this week
      const timesheetDate = new Date(timesheet.date);
      const year = timesheetDate.getFullYear();
      const weekNumber = getWeekNumber(timesheetDate);

      const projectId = timesheet.locations.projects?.id;
      if (!projectId) {
        throw new Error('Geen project gekoppeld aan deze locatie');
      }

      let weeklyStatementId: string;

      // Check for existing weekly statement
      const { data: existingStatement, error: checkError } = await supabase
        .from('weekly_statements')
        .select('id')
        .eq('project_id', projectId)
        .eq('year', year)
        .eq('week_number', weekNumber)
        .maybeSingle();

      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }

      if (existingStatement) {
        weeklyStatementId = existingStatement.id;
      } else {
        // Create new weekly statement
        // Calculate totals from timesheet entries
        let totalHours = 0;
        let totalCost = 0;

        for (const entry of timesheet.timesheet_entries) {
          totalHours += entry.regular_hours;

          // Get staff rate
          const { data: staffRate } = await supabase
            .from('staff')
            .select('hourly_rate')
            .eq('id', entry.staff_id)
            .single();

          if (staffRate?.hourly_rate) {
            totalCost += entry.regular_hours * staffRate.hourly_rate;
          }
        }

        const { data: newStatement, error: createError } = await supabase
          .from('weekly_statements')
          .insert({
            project_id: projectId,
            week_number: weekNumber,
            year,
            status: 'APPROVED',
            total_hours: totalHours,
            total_cost: totalCost,
            location_id: timesheet.location_id
          })
          .select('id')
          .single();

        if (createError) throw createError;
        weeklyStatementId = newStatement.id;
      }

      // Step 3: Create work order
      const { data: statement } = await supabase
        .from('weekly_statements')
        .select('*, projects(client_id)')
        .eq('id', weeklyStatementId)
        .single();

      if (!statement) throw new Error('Kon afrekenstaat niet ophalen');

      const clientId = (statement.projects as any)?.client_id;
      if (!clientId) throw new Error('Geen klant gekoppeld aan project');

      // Generate work order number
      const { data: woNumber, error: numberError } = await supabase
        .rpc('generate_work_order_number');

      if (numberError || !woNumber) {
        throw new Error('Kon opdrachtbon nummer niet genereren');
      }

      // Create work order
      const { data: workOrderData, error: insertError } = await supabase
        .from('work_orders')
        .insert({
          weekly_statement_id: weeklyStatementId,
          work_order_number: woNumber,
          status: 'DRAFT',
          project_id: projectId,
          client_id: clientId,
          total_amount: statement.total_cost,
        })
        .select('id')
        .single();

      if (insertError) throw insertError;
      if (!workOrderData) throw new Error('Kon opdrachtbon niet aanmaken');

      toast({
        title: 'Dagstaat goedgekeurd',
        description: `Dagstaat is goedgekeurd en opdrachtbon ${woNumber} is aangemaakt.`,
      });

      // Navigate to work order approval page
      navigate(`/work-order-approval/${workOrderData.id}`);
    } catch (err: any) {
      console.error('Error approving timesheet:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    } finally {
      setApproving(false);
    }
  };

  const getWeekNumber = (date: Date): number => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  };

  const getWeekStart = (date: Date): string => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff)).toISOString().split('T')[0];
  };

  const getWeekEnd = (date: Date): string => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? 0 : 7);
    return new Date(d.setDate(diff)).toISOString().split('T')[0];
  };

  const formatTime = (decimal: number): string => {
    const hours = Math.floor(decimal);
    const minutes = Math.round((decimal - hours) * 60);
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const getTotalHours = (): number => {
    if (!timesheet) return 0;
    return timesheet.timesheet_entries.reduce((sum, entry) => sum + entry.regular_hours, 0);
  };

  if (loading) {
    return <LoadingState message="Dagstaat laden..." />;
  }

  if (error || !timesheet) {
    return (
      <ErrorState
        title="Fout bij laden dagstaat"
        message={error || 'Dagstaat niet gevonden'}
        onRetry={() => id && fetchTimesheet(id)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-accent to-accent-hover">
              <Building2 className="h-5 w-5 text-accent-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Dagstaat Goedkeuring</h1>
              <p className="text-sm text-muted-foreground">Beoordeel en keur dagstaat goed</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/office')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Terug naar Kantoor
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Card className="shadow-medium">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-2xl">
                  Dagstaat - {format(new Date(timesheet.date), 'd MMMM yyyy', { locale: nl })}
                </CardTitle>
                <CardDescription className="mt-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>Voorman: {(timesheet.staff as any)?.full_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>
                        {(timesheet.locations.projects as any)?.clients?.name} - {timesheet.locations.projects?.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>Locatie: {timesheet.locations.name}</span>
                    </div>
                    {timesheet.submitted_at && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>
                          Ingediend: {format(new Date(timesheet.submitted_at), 'd MMM yyyy HH:mm', { locale: nl })}
                        </span>
                      </div>
                    )}
                  </div>
                </CardDescription>
              </div>
              <div>
                {timesheet.status === 'SUBMITTED' && (
                  <Badge className="bg-blue-500 text-white">Ingediend</Badge>
                )}
                {timesheet.status === 'APPROVED' && (
                  <Badge className="bg-green-600 text-white">Goedgekeurd</Badge>
                )}
                {timesheet.status === 'REJECTED' && (
                  <Badge className="bg-red-500 text-white">Afgekeurd</Badge>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-accent/10 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Totaal aantal medewerkers</p>
                <p className="text-2xl font-bold">{timesheet.timesheet_entries.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Totaal uren</p>
                <p className="text-2xl font-bold">{getTotalHours().toFixed(2)}u</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gemiddeld per medewerker</p>
                <p className="text-2xl font-bold">
                  {timesheet.timesheet_entries.length > 0
                    ? (getTotalHours() / timesheet.timesheet_entries.length).toFixed(2)
                    : '0.00'}u
                </p>
              </div>
            </div>

            {/* Entries */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Medewerkers ({timesheet.timesheet_entries.length})</h3>
              {timesheet.timesheet_entries.map((entry, index) => (
                <Card key={entry.id} className="border-l-4 border-l-primary">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <User className="h-4 w-4 text-primary" />
                          <span className="font-semibold">{(entry.staff as any)?.full_name}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Functie: {(entry.functions as any)?.label}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">{entry.regular_hours.toFixed(2)}u</p>
                      </div>
                    </div>

                    {entry.notes && (
                      <div className="mt-2 p-2 bg-accent/10 rounded text-sm">
                        <p className="font-medium mb-1">Opmerkingen:</p>
                        <p className="text-muted-foreground">{entry.notes}</p>
                      </div>
                    )}

                    {/* Overtime hours display (separate table query needed for details) */}
                    {entry.overtime_hours > 0 && (
                      <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <p className="font-medium text-sm flex items-center gap-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          Overuren: {entry.overtime_hours.toFixed(2)}u
                        </p>
                      </div>
                    )}

                    {/* Machine usage display removed (separate table query needed) */}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Notes */}
            {timesheet.notes && (
              <div className="p-4 bg-accent/10 rounded-lg">
                <h3 className="font-semibold mb-2">Algemene opmerkingen</h3>
                <p className="text-muted-foreground">{timesheet.notes}</p>
              </div>
            )}

            {/* Actions */}
            {timesheet.status === 'SUBMITTED' && (
              <div className="flex items-center justify-end gap-3 pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={() => navigate('/office')}
                  disabled={approving}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Annuleren
                </Button>
                <Button
                  onClick={approveAndCreateWorkOrder}
                  disabled={approving}
                  size="lg"
                  className="bg-green-600 hover:bg-green-700"
                >
                  {approving ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Goedkeuren...
                    </>
                  ) : (
                    <>
                      <FileSignature className="mr-2 h-5 w-5" />
                      Goedkeuren & Omzetten naar Opdrachtbon
                    </>
                  )}
                </Button>
              </div>
            )}

            {timesheet.status === 'APPROVED' && (
              <div className="flex items-center justify-center gap-2 pt-6 border-t text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Deze dagstaat is al goedgekeurd</span>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default TimesheetApproval;
