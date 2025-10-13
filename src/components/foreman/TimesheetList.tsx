import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Calendar, MapPin, Users, Wrench, Eye, Shield } from 'lucide-react';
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
    staff: { full_name: string };
    function: { label: string };
    hours_decimal: number;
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
  const [selectedTimesheetId, setSelectedTimesheetId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchTimesheets();
    }
  }, [user]);

  const fetchTimesheets = async () => {
    if (!user) return;

    setLoading(true);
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

      const { data, error } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          location:locations(
            name,
            project:projects(
              name,
              client:clients(name)
            )
          ),
          timesheet_entries!timesheet_entries_timesheet_id_fkey(
            staff:staff(full_name),
            function:functions(label),
            hours_decimal,
            machine_usage:machine_usage!machine_usage_timesheet_entry_id_fkey(
              machine:machines(name),
              qty_hours,
              qty_days
            )
          ),
          machine_usage!machine_usage_timesheet_id_fkey(
            machine:machines(name),
            qty_hours,
            qty_days,
            timesheet_entry_id
          )
        `)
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
      setTimesheets(data as any || []);
    } catch (error: any) {
      console.error('Error fetching timesheets:', error);
      toast({
        title: "Fout bij laden",
        description: error?.message || "Kon dagstaten niet laden. Controleer de console voor details.",
        variant: "destructive",
      });
      setTimesheets([]);
    } finally {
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
        return <Badge variant="outline">Vergrendeld</Badge>;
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
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
                      <div className="text-xs font-medium">
                        {entry.staff.full_name} - {entry.function.label} ({entry.hours_decimal}u)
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
