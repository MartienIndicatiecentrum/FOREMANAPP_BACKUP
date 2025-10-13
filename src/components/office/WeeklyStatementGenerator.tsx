import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Plus, Building2, Calendar } from 'lucide-react';
import { getWeek, getYear, startOfWeek, endOfWeek, format } from 'date-fns';
import { nl } from 'date-fns/locale';

interface WeeklyStatementGeneratorProps {
  onSuccess: () => void;
}

interface Project {
  id: string;
  name: string;
  client: {
    name: string;
  };
}

const WeeklyStatementGenerator = ({ onSuccess }: WeeklyStatementGeneratorProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [projectId, setProjectId] = useState('');
  const [year, setYear] = useState(getYear(new Date()).toString());
  const [weekNumber, setWeekNumber] = useState(getWeek(new Date(), { locale: nl }).toString());

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoadingProjects(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          client:clients(name)
        `)
        .eq('active', true)
        .order('name');

      if (error) throw error;
      setProjects(data || []);
    } catch (error: any) {
      console.error('Error fetching projects:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon projecten niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoadingProjects(false);
    }
  };

  const calculateWeekDates = (year: number, week: number) => {
    // Create a date for the first day of the year
    const firstDayOfYear = new Date(year, 0, 1);

    // Calculate the first Monday of the year
    const daysToMonday = (8 - firstDayOfYear.getDay()) % 7;
    const firstMonday = new Date(year, 0, 1 + daysToMonday);

    // Calculate the start of the target week
    const weekStart = new Date(firstMonday);
    weekStart.setDate(firstMonday.getDate() + (week - 1) * 7);

    // Calculate the end of the week (Sunday)
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    return {
      weekStart: format(weekStart, 'yyyy-MM-dd'),
      weekEnd: format(weekEnd, 'yyyy-MM-dd'),
    };
  };

  const handleGenerate = async () => {
    if (!projectId || !year || !weekNumber) {
      toast({
        title: 'Validatiefout',
        description: 'Vul alle velden in',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const yearNum = parseInt(year);
      const weekNum = parseInt(weekNumber);

      // Calculate week dates
      const { weekStart, weekEnd } = calculateWeekDates(yearNum, weekNum);

      // Check if statement already exists
      const { data: existing } = await supabase
        .from('weekly_statements')
        .select('id')
        .eq('project_id', projectId)
        .eq('year', yearNum)
        .eq('week_number', weekNum)
        .single();

      if (existing) {
        toast({
          title: 'Afrekenstaat bestaat al',
          description: `Er bestaat al een afrekenstaat voor week ${weekNum} van ${yearNum}`,
          variant: 'destructive',
        });
        return;
      }

      // Fetch all locked timesheets for this project and week
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          location_id,
          timesheet_entries!timesheet_entries_timesheet_id_fkey(
            id,
            staff_id,
            function_id,
            hours_decimal,
            staff(full_name),
            function:functions(id, label)
          ),
          machine_usage!machine_usage_timesheet_id_fkey(
            id,
            machine_id,
            qty_hours,
            qty_days,
            machine:machines(id, name)
          ),
          location:locations!inner(
            id,
            name,
            project_id
          )
        `)
        .eq('location.project_id', projectId)
        .gte('date', weekStart)
        .lte('date', weekEnd)
        .eq('status', 'LOCKED');

      if (timesheetsError) throw timesheetsError;

      if (!timesheets || timesheets.length === 0) {
        toast({
          title: 'Geen vergrendelde dagstaten',
          description: `Er zijn geen vergrendelde dagstaten voor week ${weekNum} van ${yearNum}`,
          variant: 'destructive',
        });
        return;
      }

      // Calculate totals
      let totalHours = 0;
      let totalStaffCosts = 0;
      let totalMachineCosts = 0;

      // Process timesheet entries
      for (const timesheet of timesheets) {
        if (timesheet.timesheet_entries && Array.isArray(timesheet.timesheet_entries)) {
          for (const entry of timesheet.timesheet_entries) {
            totalHours += entry.hours_decimal || 0;

            // Fetch rate for this function
            if (entry.function_id) {
              try {
                const { data: rate } = await supabase.rpc('get_function_rate', {
                  _function_id: entry.function_id,
                  _project_id: projectId,
                  _rate_date: timesheet.date,
                });

                if (rate) {
                  totalStaffCosts += (entry.hours_decimal || 0) * rate;
                }
              } catch (err) {
                console.warn('Failed to fetch rate for entry:', err);
              }
            }
          }
        }

        // Process machine usage
        if (timesheet.machine_usage && Array.isArray(timesheet.machine_usage)) {
          for (const usage of timesheet.machine_usage) {
            if (usage.machine_id) {
              try {
                const { data: rates } = await supabase.rpc('get_machine_rate', {
                  _machine_id: usage.machine_id,
                  _project_id: projectId,
                  _rate_date: timesheet.date,
                });

                if (rates && rates.length > 0) {
                  const rateData = rates[0];
                  const hourCost = (usage.qty_hours || 0) * (rateData.rate_hour || 0);
                  const dayCost = (usage.qty_days || 0) * (rateData.rate_day || 0);
                  totalMachineCosts += hourCost + dayCost;
                }
              } catch (err) {
                console.warn('Failed to fetch rate for machine:', err);
              }
            }
          }
        }
      }

      const totalCosts = totalStaffCosts + totalMachineCosts;

      // Create the weekly statement
      const { data: statement, error: statementError } = await supabase
        .from('weekly_statements')
        .insert({
          project_id: projectId,
          week_number: weekNum,
          year: yearNum,
          week_start: weekStart,
          week_end: weekEnd,
          status: 'DRAFT',
          total_hours: totalHours,
          total_staff_costs: totalStaffCosts,
          total_machine_costs: totalMachineCosts,
          total_costs: totalCosts,
          btw_percentage: 21.0,
        })
        .select()
        .single();

      if (statementError) throw statementError;

      toast({
        title: 'Afrekenstaat aangemaakt',
        description: `Afrekenstaat voor week ${weekNum} is succesvol aangemaakt`,
      });

      // Reset form
      setProjectId('');
      setWeekNumber(getWeek(new Date(), { locale: nl }).toString());
      setYear(getYear(new Date()).toString());

      // Refresh the list
      onSuccess();
    } catch (error: any) {
      console.error('Error generating statement:', error);
      toast({
        title: 'Fout bij aanmaken',
        description: error.message || 'Kon afrekenstaat niet aanmaken',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate year options (current year ± 2)
  const currentYear = getYear(new Date());
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  // Generate week options (1-53)
  const weeks = Array.from({ length: 53 }, (_, i) => i + 1);

  if (loadingProjects) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 bg-muted/30">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Nieuwe Afrekenstaat Aanmaken
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="project">
              <Building2 className="inline h-4 w-4 mr-1" />
              Project
            </Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger id="project">
                <SelectValue placeholder="Selecteer project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.client.name} - {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="year">
              <Calendar className="inline h-4 w-4 mr-1" />
              Jaar
            </Label>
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

          <div className="space-y-2">
            <Label htmlFor="week">
              <Calendar className="inline h-4 w-4 mr-1" />
              Weeknummer
            </Label>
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
        </div>

        <Button onClick={handleGenerate} disabled={loading} className="mt-4">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Plus className="mr-2 h-4 w-4" />
          Afrekenstaat Aanmaken
        </Button>
      </Card>
    </div>
  );
};

export default WeeklyStatementGenerator;
