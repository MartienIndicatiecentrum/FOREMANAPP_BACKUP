import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Calendar, MapPin, Users, Wrench, Check, X, Euro } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface TimesheetEntry {
  staff: { full_name: string };
  function: { label: string };
  hours_decimal: number;
  rate_hour?: number;
  total_cost?: number;
}

interface MachineUsage {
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
  status: string;
  notes: string;
  foreman: { full_name: string };
  location: {
    name: string;
    project: {
      name: string;
      client: { name: string };
      id: string;
    };
  };
  timesheet_entries: TimesheetEntry[];
  machine_usage: MachineUsage[];
}

const TimesheetOverview = () => {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const canViewCosts = ['OFFICE', 'ADMIN'].includes(userRole);

  useEffect(() => {
    fetchTimesheets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTimesheets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          foreman:foreman_id(full_name:profiles!inner(full_name)),
          location:locations(
            name,
            project:projects(
              id,
              name,
              client:clients(name)
            )
          ),
          timesheet_entries(
            id,
            staff:staff(full_name),
            function:functions(id, label),
            hours_decimal
          ),
          machine_usage(
            id,
            machine:machines(id, name),
            qty_hours,
            qty_days
          )
        `)
        .in('status', ['SUBMITTED'])
        .order('date', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Process data and add costs if user has permission
      const processedData = await Promise.all((data || []).map(async (ts: any) => {
        const timesheet = {
          ...ts,
          foreman: { full_name: ts.foreman?.full_name || 'Onbekend' }
        };

        // Add cost calculations only for OFFICE/ADMIN roles
        if (canViewCosts && ts.location?.project?.id) {
          const projectId = ts.location.project.id;
          const timesheetDate = ts.date;

          // Calculate costs for entries
          timesheet.timesheet_entries = await Promise.all(
            (ts.timesheet_entries || []).map(async (entry: any) => {
              if (!entry.function?.id) return entry;

              // Get rate using RPC
              const { data: rate } = await supabase.rpc('get_function_rate', {
                _function_id: entry.function.id,
                _project_id: projectId,
                _rate_date: timesheetDate
              });

              return {
                ...entry,
                rate_hour: rate,
                total_cost: rate ? entry.hours_decimal * rate : null
              };
            })
          );

          // Calculate costs for machine usage
          timesheet.machine_usage = await Promise.all(
            (ts.machine_usage || []).map(async (usage: any) => {
              if (!usage.machine?.id) return usage;

              // Get rate using RPC
              const { data: rates } = await supabase.rpc('get_machine_rate', {
                _machine_id: usage.machine.id,
                _project_id: projectId,
                _rate_date: timesheetDate
              });

              const rateHour = rates?.[0]?.rate_hour || null;
              const rateDay = rates?.[0]?.rate_day || null;

              const hourCost = usage.qty_hours && rateHour ? usage.qty_hours * rateHour : 0;
              const dayCost = usage.qty_days && rateDay ? usage.qty_days * rateDay : 0;

              return {
                ...usage,
                rate_hour: rateHour,
                rate_day: rateDay,
                total_cost: hourCost + dayCost
              };
            })
          );
        }

        return timesheet;
      }));

      setTimesheets(processedData as any);
    } catch (error) {
      console.error('Error fetching timesheets:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon dagstaten niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateTimesheetTotal = (timesheet: Timesheet): number => {
    if (!canViewCosts) return 0;

    const entriesTotal = timesheet.timesheet_entries.reduce(
      (sum, entry) => sum + (entry.total_cost || 0),
      0
    );

    const machineTotal = timesheet.machine_usage.reduce(
      (sum, usage) => sum + (usage.total_cost || 0),
      0
    );

    return entriesTotal + machineTotal;
  };

  const formatCurrency = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const handleLock = async (id: string) => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'LOCKED' })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Dagstaat vergrendeld',
        description: 'De dagstaat is vergrendeld voor verdere verwerking',
      });

      fetchTimesheets();
    } catch (error: any) {
      console.error('Error locking timesheet:', error);
      toast({
        title: 'Fout bij vergrendelen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'SUBMITTED':
        return <Badge className="bg-warning text-warning-foreground">Te Verwerken</Badge>;
      case 'LOCKED':
        return <Badge className="bg-success text-success-foreground">Vergrendeld</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (timesheets.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Geen ingediende dagstaten</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {timesheets.map((timesheet) => (
        <Card key={timesheet.id} className="hover:shadow-medium transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-semibold">
                    {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    - Voorman: {timesheet.foreman.full_name}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span>
                    {timesheet.location.project.client.name} - {timesheet.location.project.name} - {timesheet.location.name}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(timesheet.status)}
                {timesheet.status === 'SUBMITTED' && (
                  <Button size="sm" onClick={() => handleLock(timesheet.id)}>
                    <Check className="h-4 w-4 mr-1" />
                    Vergrendelen
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Medewerkers ({timesheet.timesheet_entries.length})</span>
                </div>
                <div className="space-y-1 pl-6">
                  {timesheet.timesheet_entries.map((entry, idx) => (
                    <div key={idx} className="flex justify-between items-start gap-2">
                      <div className="text-xs flex-1">
                        <span className="font-medium">{entry.staff.full_name}</span>
                        <span className="text-muted-foreground"> - {entry.function.label}</span>
                        <span className="text-muted-foreground"> ({entry.hours_decimal}u)</span>
                      </div>
                      {canViewCosts && entry.total_cost !== null && entry.total_cost !== undefined && (
                        <div className="text-xs font-medium text-right whitespace-nowrap">
                          {formatCurrency(entry.total_cost)}
                          <div className="text-[10px] text-muted-foreground">
                            @ {formatCurrency(entry.rate_hour)}/u
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {timesheet.machine_usage.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                    <Wrench className="h-4 w-4" />
                    <span className="font-medium">Materieel ({timesheet.machine_usage.length})</span>
                  </div>
                  <div className="space-y-1 pl-6">
                    {timesheet.machine_usage.map((usage, idx) => (
                      <div key={idx} className="flex justify-between items-start gap-2">
                        <div className="text-xs flex-1">
                          <span className="font-medium">{usage.machine.name}</span>
                          {usage.qty_hours > 0 && <span className="text-muted-foreground"> ({usage.qty_hours}u)</span>}
                          {usage.qty_days > 0 && <span className="text-muted-foreground"> ({usage.qty_days}d)</span>}
                        </div>
                        {canViewCosts && usage.total_cost !== null && usage.total_cost !== undefined && (
                          <div className="text-xs font-medium text-right whitespace-nowrap">
                            {formatCurrency(usage.total_cost)}
                            {usage.qty_hours > 0 && usage.rate_hour && (
                              <div className="text-[10px] text-muted-foreground">
                                @ {formatCurrency(usage.rate_hour)}/u
                              </div>
                            )}
                            {usage.qty_days > 0 && usage.rate_day && (
                              <div className="text-[10px] text-muted-foreground">
                                @ {formatCurrency(usage.rate_day)}/d
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {canViewCosts && (
              <div className="mt-4 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Euro className="h-4 w-4 text-primary" />
                    <span>Totaal dagstaat</span>
                  </div>
                  <div className="text-lg font-bold text-primary">
                    {formatCurrency(calculateTimesheetTotal(timesheet))}
                  </div>
                </div>
              </div>
            )}

            {timesheet.notes && (
              <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                {timesheet.notes}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default TimesheetOverview;
