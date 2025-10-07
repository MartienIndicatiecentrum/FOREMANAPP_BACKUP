import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Calendar, MapPin, Users, Wrench, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';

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
    };
  };
  timesheet_entries: Array<{
    staff: { full_name: string };
    function: { label: string };
    hours_decimal: number;
  }>;
  machine_usage: Array<{
    machine: { name: string };
    qty_hours: number;
    qty_days: number;
  }>;
}

const TimesheetOverview = () => {
  const { toast } = useToast();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTimesheets();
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
              name,
              client:clients(name)
            )
          ),
          timesheet_entries(
            staff:staff(full_name),
            function:functions(label),
            hours_decimal
          ),
          machine_usage(
            machine:machines(name),
            qty_hours,
            qty_days
          )
        `)
        .in('status', ['SUBMITTED'])
        .order('date', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      // Flatten foreman data structure
      const processedData = (data || []).map((ts: any) => ({
        ...ts,
        foreman: { full_name: ts.foreman?.full_name || 'Onbekend' }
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
                    <div key={idx} className="text-xs">
                      {entry.staff.full_name} - {entry.function.label} ({entry.hours_decimal}u)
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
  );
};

export default TimesheetOverview;
