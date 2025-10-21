import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Calendar, MapPin, Users, Wrench, Eye, Shield, Building2 } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import TimesheetDetail from './TimesheetDetail';

interface Timesheet {
  id: string;
  date: string;
  status: string;
  notes: string;
  location: {
    name: string;
    project: {
      name: string;
      client: { name: string };
    };
  };
  timesheet_entries: Array<{
    staff: { full_name: string; zzp?: string };
    function: { label: string };
    hours_decimal: number;
    zzp?: boolean;
    machine_usage: Array<{
      machine: { name: string };
      qty_hours: number;
      qty_days: number;
    }>;
  }>;
  machine_usage: Array<{
    machine: { name: string };
    qty_hours: number;
    qty_days: number;
    timesheet_entry_id: string | null;
  }>;
}

interface TimesheetListProps {
  onEdit?: (timesheetId: string) => void;
}

const TimesheetList = ({ onEdit }: TimesheetListProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [selectedTimesheetId, setSelectedTimesheetId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchTimesheets();
    }
  }, [user]);

  const fetchTimesheets = async () => {
    if (!user) return;

    setLoadTimedOut(false);
    setLoading(true);
    const timeoutId = setTimeout(() => {
      setLoadTimedOut(true);
      setLoading(false);
      toast({
        title: 'Traag antwoord',
        description: 'Dagstaten laden duurde te lang. Probeer opnieuw.',
        variant: 'destructive',
      });
    }, 8000);
    try {
      // Get staff_id for current user
      const { data: staffRecord, error: staffError } = await supabase
        .from('staff')
        .select('id')
        .eq('user_id', user.id)
        .eq('active', true)
        .single();

      if (staffError || !staffRecord) {
        console.error('No staff record found for user:', user.id);
        setTimesheets([]);
        setLoading(false);
        return;
      }

      // Fetch timesheets WITHOUT embedding to avoid FK ambiguity
      const { data, error } = await supabase
        .from('timesheets')
        .select('id, date, status, notes, location_id')
        .eq('foreman_id', staffRecord.id)
        .order('date', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error fetching timesheets:', error);
        console.error('Error details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        throw error;
      }

      if (!data || data.length === 0) {
        setTimesheets([]);
        return;
      }

      const timesheetIds = data.map(t => t.id);
      const locationIds = [...new Set(data.map(t => t.location_id))];

      // Fetch timesheet entries separately
      const { data: entries, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select('id, timesheet_id, staff_id, function_id, hours_decimal, zzp')
        .in('timesheet_id', timesheetIds);

      if (entriesError) throw entriesError;

      // Fetch machine usage separately
      const { data: machines, error: machinesError } = await supabase
        .from('machine_usage')
        .select('id, timesheet_id, machine_id, qty_hours, qty_days, timesheet_entry_id')
        .in('timesheet_id', timesheetIds);

      if (machinesError) throw machinesError;

      // Fetch locations
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id, name, project_id')
        .in('id', locationIds);

      if (locationsError) throw locationsError;

      // Fetch projects
      const projectIds = [...new Set(locations?.map(l => l.project_id) || [])];
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('id, name, client_id')
        .in('id', projectIds);

      if (projectsError) throw projectsError;

      // Fetch clients
      const clientIds = [...new Set(projects?.map(p => p.client_id) || [])];
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('id, name')
        .in('id', clientIds);

      if (clientsError) throw clientsError;

      // Fetch staff
      const staffIds = [...new Set(entries?.map(e => e.staff_id) || [])];
      const { data: staffData, error: staffDataError } = await supabase
        .from('staff')
        .select('id, full_name, zzp')
        .in('id', staffIds);

      if (staffDataError) throw staffDataError;

      // Fetch functions
      const functionIds = [...new Set(entries?.map(e => e.function_id) || [])];
      const { data: functions, error: functionsError } = await supabase
        .from('functions')
        .select('id, label')
        .in('id', functionIds);

      if (functionsError) throw functionsError;

      // Fetch machines
      const machineIds = [...new Set(machines?.map(m => m.machine_id) || [])];
      const { data: machineData, error: machineError } = await supabase
        .from('machines')
        .select('id, name')
        .in('id', machineIds);

      if (machineError) throw machineError;

      // Create lookup maps
      const locationMap = new Map(locations?.map(l => [l.id, l]) || []);
      const projectMap = new Map(projects?.map(p => [p.id, p]) || []);
      const clientMap = new Map(clients?.map(c => [c.id, c]) || []);
      const staffMap = new Map(staffData?.map(s => [s.id, s]) || []);
      const functionMap = new Map(functions?.map(f => [f.id, f]) || []);
      const machineMap = new Map(machineData?.map(m => [m.id, m]) || []);

      // Manually join the data
      const timesheetsWithData = data.map(timesheet => {
        const location = locationMap.get(timesheet.location_id);
        const project = location ? projectMap.get(location.project_id) : null;
        const client = project ? clientMap.get(project.client_id) : null;

        const timesheetEntries = entries?.filter(e => e.timesheet_id === timesheet.id) || [];
        const timesheetMachines = machines?.filter(m => m.timesheet_id === timesheet.id) || [];

        return {
          id: timesheet.id,
          date: timesheet.date,
          status: timesheet.status,
          notes: timesheet.notes,
          location: {
            name: location?.name || 'Onbekend',
            project: {
              name: project?.name || 'Onbekend',
              client: {
                name: client?.name || 'Onbekend',
              },
            },
          },
          timesheet_entries: timesheetEntries.map(entry => {
            const entryMachines = timesheetMachines.filter(m => m.timesheet_entry_id === entry.id);
            const staffInfo = staffMap.get(entry.staff_id);
            return {
              staff: {
                full_name: staffInfo?.full_name || 'Onbekend',
                zzp: staffInfo?.zzp,
              },
              function: {
                label: functionMap.get(entry.function_id)?.label || 'Onbekend',
              },
              hours_decimal: entry.hours_decimal,
              zzp: entry.zzp,
              machine_usage: entryMachines.map(m => ({
                machine: {
                  name: machineMap.get(m.machine_id)?.name || 'Onbekend',
                },
                qty_hours: m.qty_hours,
                qty_days: m.qty_days,
              })),
            };
          }),
          machine_usage: timesheetMachines
            .filter(m => !m.timesheet_entry_id)
            .map(m => ({
              machine: {
                name: machineMap.get(m.machine_id)?.name || 'Onbekend',
              },
              qty_hours: m.qty_hours,
              qty_days: m.qty_days,
              timesheet_entry_id: null,
            })),
        };
      });

      setTimesheets(timesheetsWithData as any);
    } catch (error: any) {
      console.error('Error fetching timesheets:', error);
      toast({
        title: "Fout bij laden",
        description: error?.message || "Kon dagstaten niet laden. Controleer de console voor details.",
        variant: "destructive",
      });
      setTimesheets([]);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'SUBMITTED':
        return <Badge className="bg-success text-success-foreground">Opgeslagen</Badge>;
      case 'LOCKED':
        return <Badge variant="outline">Goedgekeurd</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleViewDetails = (timesheetId: string) => {
    setSelectedTimesheetId(timesheetId);
  };

  const handleBackToList = () => {
    setSelectedTimesheetId(null);
    fetchTimesheets(); // Refresh the list
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        {loadTimedOut && (
          <Button size="sm" variant="outline" onClick={fetchTimesheets}>Probeer opnieuw</Button>
        )}
      </div>
    );
  }

  if (timesheets.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Nog geen dagstaten</p>
      </div>
    );
  }

  // Show detail view if a timesheet is selected
  if (selectedTimesheetId) {
    return (
      <TimesheetDetail
        timesheetId={selectedTimesheetId}
        onBack={handleBackToList}
        onEdit={onEdit}
      />
    );
  }

  return (
    <>
      <div className="space-y-4">
        {timesheets.map((timesheet) => (
          <Card
            key={timesheet.id}
            className="hover:shadow-medium transition-shadow cursor-pointer"
            onClick={() => handleViewDetails(timesheet.id)}
          >
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-semibold">
                    {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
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
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(timesheet.id);
                        }}
                        aria-label="Dagstaat bekijken"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Bekijken</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                {timesheet.status === 'DRAFT' && (
                  <Shield className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Medewerkers ({timesheet.timesheet_entries.length})</span>
                </div>
                <div className="space-y-2 pl-6">
                  {timesheet.timesheet_entries.map((entry, idx) => (
                    <div key={idx} className="border-l-2 border-primary/30 pl-3">
                      <div className="text-xs font-medium flex items-center gap-1.5">
                        <span>{entry.staff.full_name} - {entry.function.label} ({entry.hours_decimal}u)</span>
                        {(entry.zzp || entry.staff.zzp === 'true') && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 gap-0.5">
                            <Building2 className="h-2.5 w-2.5" />
                            ZZP
                          </Badge>
                        )}
                      </div>
                      {entry.machine_usage && entry.machine_usage.length > 0 && (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Wrench className="h-3 w-3" />
                            <span>Materieel:</span>
                          </div>
                          {entry.machine_usage.map((usage, machineIdx) => (
                            <div key={machineIdx} className="text-xs text-muted-foreground pl-4">
                              • {usage.machine.name}
                              {usage.qty_hours > 0 && ` (${usage.qty_hours}u)`}
                              {usage.qty_days > 0 && ` (${usage.qty_days}d)`}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {timesheet.machine_usage.filter(usage => !usage.timesheet_entry_id).length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                    <Wrench className="h-4 w-4" />
                    <span className="font-medium">Overig Materieel ({timesheet.machine_usage.filter(usage => !usage.timesheet_entry_id).length})</span>
                  </div>
                  <div className="space-y-1 pl-6">
                    {timesheet.machine_usage
                      .filter(usage => !usage.timesheet_entry_id)
                      .map((usage, idx) => (
                        <div key={idx} className="text-xs">
                          {usage.machine.name}
                          {usage.qty_hours > 0 && ` (${usage.qty_hours}u)`}
                          {usage.qty_days > 0 && ` (${usage.qty_days}d)`}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {timesheet.notes && (
              <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                {timesheet.notes}
              </div>
            )}
          </CardContent>
        </Card>
        ))}
      </div>
    </>
  );
};

export default TimesheetList;
