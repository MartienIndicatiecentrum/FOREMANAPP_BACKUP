import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Plus, Building2, Calendar, AlertTriangle, CheckCircle2, X, FileText, Clock, Users } from 'lucide-react';
import { getWeek, getYear, startOfWeek, endOfWeek, format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { updateTimesheetStatus } from '@/lib/api';

interface WeeklyStatementGeneratorProps {
  onSuccess: () => void;
  preFill?: {
    projectId: string;
    year: number;
    weekNumber: number;
  } | null;
  onClearPreFill?: () => void;
}

interface Project {
  id: string;
  name: string;
  client: {
    name: string;
  };
}

interface TimesheetPreview {
  id: string;
  date: string;
  status: string;
  foreman_name: string;
  location_name: string;
  total_hours: number;
  total_entries: number;
}

const WeeklyStatementGenerator = ({ onSuccess, preFill, onClearPreFill }: WeeklyStatementGeneratorProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [previewTimesheets, setPreviewTimesheets] = useState<TimesheetPreview[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [approvingIds, setApprovingIds] = useState<Set<string>>(new Set());

  const [projectId, setProjectId] = useState('');
  const [year, setYear] = useState(getYear(new Date()).toString());
  const [weekNumber, setWeekNumber] = useState(getWeek(new Date(), { locale: nl }).toString());

  useEffect(() => {
    fetchProjects();
  }, []);

  // Handle preFill data
  useEffect(() => {
    if (preFill) {
      setProjectId(preFill.projectId);
      setYear(preFill.year.toString());
      setWeekNumber(preFill.weekNumber.toString());
    }
  }, [preFill]);

  // Load preview when project, year, or week changes
  useEffect(() => {
    if (projectId && year && weekNumber) {
      loadPreviewTimesheets();
    } else {
      setPreviewTimesheets([]);
    }
  }, [projectId, year, weekNumber]);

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
        .eq('is_active', true)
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

  const loadPreviewTimesheets = async () => {
    if (!projectId || !year || !weekNumber) {
      console.log('⚠️ Preview skipped: missing required fields', { projectId, year, weekNumber });
      return;
    }

    setLoadingPreview(true);
    console.log('📊 Loading preview timesheets for:', { projectId, year, weekNumber });

    try {
      const yearNum = parseInt(year);
      const weekNum = parseInt(weekNumber);

      // Calculate week dates
      const { weekStart, weekEnd } = calculateWeekDates(yearNum, weekNum);
      console.log('📅 Week dates calculated:', { weekStart, weekEnd });

      // Fetch locations for this project
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id, name')
        .eq('project_id', projectId);

      if (locationsError) {
        console.error('❌ Error fetching locations:', locationsError);
        throw locationsError;
      }

      const locationIds = locations?.map(l => l.id) || [];
      console.log('📍 Found locations:', locationIds.length);

      if (locationIds.length === 0) {
        console.warn('⚠️ No locations found for this project');
        setPreviewTimesheets([]);
        return;
      }

      // Fetch timesheets for this week
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          location_id,
          foreman:staff!timesheets_foreman_id_fkey(name),
          timesheet_entries!timesheet_entries_timesheet_id_fkey(
            regular_hours
          )
        `)
        .in('location_id', locationIds)
        .gte('date', weekStart)
        .lte('date', weekEnd)
        .in('status', ['SUBMITTED', 'LOCKED'])
        .order('date');

      if (timesheetsError) {
        console.error('❌ Error fetching timesheets:', timesheetsError);
        throw timesheetsError;
      }

      console.log('📝 Found timesheets:', timesheets?.length || 0);

      // Transform to preview format
      const locationMap = new Map(locations?.map(l => [l.id, l.name]) || []);

      const preview: TimesheetPreview[] = (timesheets || []).map((ts: any) => {
        const totalHours = ts.timesheet_entries?.reduce(
          (sum: number, entry: any) => sum + (entry.regular_hours || 0),
          0
        ) || 0;

        return {
          id: ts.id,
          date: ts.date,
          status: ts.status,
          foreman_name: ts.foreman?.name || 'Onbekend',
          location_name: locationMap.get(ts.location_id) || 'Onbekend',
          total_hours: totalHours,
          total_entries: ts.timesheet_entries?.length || 0,
        };
      });

      console.log('✅ Preview loaded successfully:', preview.length, 'timesheets');
      setPreviewTimesheets(preview);
    } catch (error: any) {
      console.error('❌ Error loading preview:', error);
      toast({
        title: 'Fout bij laden preview',
        description: error.message || 'Kon dagstaten niet laden',
        variant: 'destructive',
      });
      setPreviewTimesheets([]);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleApproveTimesheet = async (timesheetId: string) => {
    // Prevent double-approval
    if (approvingIds.has(timesheetId)) return;

    setApprovingIds((prev) => new Set(prev).add(timesheetId));

    try {
      await updateTimesheetStatus(timesheetId, 'LOCKED');

      toast({
        title: 'Dagstaat goedgekeurd',
        description: 'De dagstaat is goedgekeurd',
      });

      // Refresh preview
      await loadPreviewTimesheets();

      // Trigger parent refresh to update statements overview
      onSuccess();
    } catch (err: any) {
      console.error('Error approving timesheet:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Kon dagstaat niet goedkeuren',
        variant: 'destructive',
      });
    } finally {
      setApprovingIds((prev) => {
        const next = new Set(prev);
        next.delete(timesheetId);
        return next;
      });
    }
  };

  const calculateWeekDates = (year: number, week: number) => {
    // Use date-fns to calculate week dates consistently with SQL
    // Create a date in the middle of the target week to ensure correct year
    const jan4 = new Date(year, 0, 4); // January 4th is always in week 1

    // Calculate days from week 1 to target week
    const daysFromWeek1 = (week - 1) * 7;

    // Get the Monday of week 1
    const week1Monday = startOfWeek(jan4, { weekStartsOn: 1, locale: nl });

    // Calculate the Monday of target week
    const targetMonday = new Date(week1Monday);
    targetMonday.setDate(week1Monday.getDate() + daysFromWeek1);

    // Calculate Sunday (end of week)
    const targetSunday = new Date(targetMonday);
    targetSunday.setDate(targetMonday.getDate() + 6);

    return {
      weekStart: format(targetMonday, 'yyyy-MM-dd'),
      weekEnd: format(targetSunday, 'yyyy-MM-dd'),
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

      // Debug: Log calculated dates
      console.log('📅 Week calculation:', {
        weekNumber: weekNum,
        year: yearNum,
        calculatedStart: weekStart,
        calculatedEnd: weekEnd,
      });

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

      // Fetch locations for this project
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id')
        .eq('project_id', projectId);

      if (locationsError) throw locationsError;

      const locationIds = locations?.map(l => l.id) || [];

      if (locationIds.length === 0) {
        toast({
          title: 'Geen locaties gevonden',
          description: 'Dit project heeft geen locaties',
          variant: 'destructive',
        });
        return;
      }

      // Fetch locked timesheets WITHOUT embedding to avoid FK ambiguity
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select('id, date, location_id')
        .in('location_id', locationIds)
        .gte('date', weekStart)
        .lte('date', weekEnd)
        .eq('status', 'LOCKED');

      if (timesheetsError) throw timesheetsError;

      if (!timesheets || timesheets.length === 0) {
        toast({
          title: 'Geen goedgekeurde dagstaten',
          description: `Er zijn geen goedgekeurde dagstaten voor week ${weekNum} van ${yearNum}`,
          variant: 'destructive',
        });
        return;
      }

      const timesheetIds = timesheets.map(t => t.id);

      // Fetch timesheet entries with staff ZZP status
      const { data: entries, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select(`
          id,
          timesheet_id,
          staff_id,
          function_id,
          hours_decimal,
          staff:staff(zzp)
        `)
        .in('timesheet_id', timesheetIds);

      if (entriesError) throw entriesError;

      // Fetch machine usage separately
      const { data: machines, error: machinesError } = await supabase
        .from('machine_usage')
        .select('id, timesheet_id, machine_id, qty_hours, qty_days')
        .in('timesheet_id', timesheetIds);

      if (machinesError) throw machinesError;

      // Organize data by timesheet
      const timesheetsWithData = timesheets.map(timesheet => ({
        ...timesheet,
        timesheet_entries: entries?.filter(e => e.timesheet_id === timesheet.id) || [],
        machine_usage: machines?.filter(m => m.timesheet_id === timesheet.id) || [],
      }));

      // Calculate totals
      let totalHours = 0;
      let totalStaffCosts = 0;
      let totalMachineCosts = 0;

      // Process timesheet entries
      for (const timesheet of timesheetsWithData) {
        if (timesheet.timesheet_entries && Array.isArray(timesheet.timesheet_entries)) {
          for (const entry of timesheet.timesheet_entries) {
            totalHours += entry.regular_hours || 0;

            // Fetch rate for this function
            if (entry.function_id) {
              try {
                // Determine if this is a ZZP worker
                const isZzp = entry.staff?.zzp === 'true' || entry.staff?.zzp === true;

                // Use the new kantoor.get_hourly_rate function that supports ZZP rates
                const { data: rate, error: rateError } = await supabase.rpc('get_hourly_rate', {
                  p_function_id: entry.function_id,
                  p_is_zzp: isZzp,
                  p_scope: 'PROJECT',
                  p_scope_id: projectId,
                });

                if (rateError) {
                  console.warn('Failed to fetch rate for entry:', rateError);
                } else if (rate) {
                  totalStaffCosts += (entry.regular_hours || 0) * rate;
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
                // Find the original timesheet to get the date
                const originalTimesheet = timesheets.find(t => t.id === timesheet.id);
                
                // Try to get machine rates from rate_cards table
                const { data: rateCards, error: rateError } = await supabase
                  .from('rate_cards')
                  .select('rate_hour, rate_day')
                  .eq('machine_id', usage.machine_id)
                  .eq('is_active', true)
                  .order('created_at', { ascending: false })
                  .limit(1);

                if (rateError) {
                  console.warn('Failed to fetch rate cards for machine:', rateError);
                }

                let hourCost = 0;
                let dayCost = 0;

                if (rateCards && rateCards.length > 0) {
                  const rateData = rateCards[0];
                  hourCost = (usage.qty_hours || 0) * (rateData.rate_hour || 0);
                  dayCost = (usage.qty_days || 0) * (rateData.rate_day || 0);
                } else {
                  // Fallback rates if no rate card found
                  const fallbackHourRate = 50; // €50/hour
                  const fallbackDayRate = 400; // €400/day
                  
                  hourCost = (usage.qty_hours || 0) * fallbackHourRate;
                  dayCost = (usage.qty_days || 0) * fallbackDayRate;
                }

                // If machine unit is DAY but only hours are provided, convert hours to days
                if (usage.qty_hours > 0 && usage.qty_days === 0) {
                  // Check machine unit - if DAY, convert hours to days
                  const { data: machineData } = await supabase
                    .from('machines')
                    .select('unit')
                    .eq('id', usage.machine_id)
                    .single();

                  if (machineData?.unit === 'DAY') {
                    const daysFromHours = usage.qty_hours / 8;
                    const dailyRate = rateCards?.[0]?.rate_day || 400;
                    dayCost = daysFromHours * dailyRate;
                    hourCost = 0; // Reset hour cost since we're using day calculation
                  }
                }

                totalMachineCosts += hourCost + dayCost;
              } catch (err) {
                console.warn('Failed to process machine usage:', err);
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

      // ========================================
      // AUTO-GENERATE WORK ORDER FROM STATEMENT
      // ========================================
      try {
        // Get the next work order number
        const { data: maxWorkOrder } = await supabase
          .from('work_orders')
          .select('work_order_number')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        const nextWorkOrderNumber = maxWorkOrder && maxWorkOrder.work_order_number
          ? (parseInt(maxWorkOrder.work_order_number) + 1).toString()
          : '10001';

        // Get client_id from project
        const { data: project } = await supabase
          .from('projects')
          .select('client_id')
          .eq('id', projectId)
          .single();

        if (!project) {
          console.error('Failed to fetch project for work order generation');
          throw new Error('Project niet gevonden voor werkbon aanmaken');
        }

        // Calculate BTW
        const btwAmount = totalCosts * 0.21; // 21% BTW

        // Create work order linked to this weekly statement
        const { data: workOrder, error: workOrderError } = await supabase
          .from('work_orders')
          .insert({
            work_order_number: nextWorkOrderNumber,
            weekly_statement_id: statement.id,
            client_id: project.client_id,
            project_id: projectId,
            total_costs: totalCosts,
            btw_amount: btwAmount,
            status: 'DRAFT',
          })
          .select()
          .single();

        if (workOrderError) {
          console.error('Work order creation failed:', workOrderError);
          throw new Error(`Werkbon kon niet worden aangemaakt: ${workOrderError.message}`);
        }

        console.log('✅ Work order auto-generated:', workOrder.work_order_number);

        toast({
          title: 'Afrekenstaat en Werkbon aangemaakt',
          description: `Afrekenstaat voor week ${weekNum} en werkbon ${nextWorkOrderNumber} zijn succesvol aangemaakt`,
        });
      } catch (workOrderErr: any) {
        console.error('Work order generation error:', workOrderErr);
        // Don't fail the entire operation, but warn the user
        toast({
          title: 'Waarschuwing',
          description: `Afrekenstaat is aangemaakt, maar werkbon generatie mislukt: ${workOrderErr.message}`,
          variant: 'destructive',
        });
      }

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

  const hasUnlockedTimesheets = previewTimesheets.some(ts => ts.status === 'SUBMITTED');
  const allLocked = previewTimesheets.every(ts => ts.status === 'LOCKED');
  const totalPreviewHours = previewTimesheets.reduce((sum, ts) => sum + ts.total_hours, 0);

  return (
    <div className="space-y-4">
      {preFill && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Pre-filled met geselecteerde week uit dagstaten overzicht</span>
            <Button variant="ghost" size="sm" onClick={onClearPreFill}>
              <X className="h-4 w-4" />
              Wissen
            </Button>
          </AlertDescription>
        </Alert>
      )}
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

      {/* Preview Section - Always visible when any field is selected */}
      {(projectId || year || weekNumber) && (
        <Card className="p-4 border-2 border-primary/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-primary" />
              Preview Dagstaten
              {projectId && year && weekNumber && (
                <Badge variant="outline" className="ml-2">
                  Week {weekNumber} - {year}
                </Badge>
              )}
            </h3>
            {loadingPreview && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          </div>

          {/* Show instruction if not all fields selected */}
          {(!projectId || !year || !weekNumber) && (
            <Alert className="bg-blue-50 border-blue-200">
              <AlertTriangle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                Selecteer eerst een project, jaar en weeknummer om de dagstaten voor deze week te bekijken.
              </AlertDescription>
            </Alert>
          )}

          {/* Warning for unlocked timesheets */}
          {projectId && year && weekNumber && hasUnlockedTimesheets && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Er zijn nog dagstaten die niet goedgekeurd zijn. Klik op het badge om deze goed te keuren. Alleen goedgekeurde dagstaten worden opgenomen in de afrekenstaat.
              </AlertDescription>
            </Alert>
          )}

          {/* No timesheets found */}
          {projectId && year && weekNumber && !loadingPreview && previewTimesheets.length === 0 && (
            <Alert className="bg-orange-50 border-orange-200">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-900">
                <div className="space-y-2">
                  <p className="font-medium">Geen dagstaten gevonden voor deze week</p>
                  <p className="text-sm">
                    Controleer of er dagstaten zijn ingediend en goedgekeurd voor dit project in de geselecteerde week.
                  </p>
                  <p className="text-sm">
                    Mogelijke oorzaken:
                  </p>
                  <ul className="text-sm list-disc list-inside ml-2">
                    <li>Geen dagstaten ingediend voor deze week</li>
                    <li>Dagstaten zijn nog niet goedgekeurd (status moet SUBMITTED of LOCKED zijn)</li>
                    <li>Verkeerde week of project geselecteerd</li>
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Summary */}
          {previewTimesheets.length > 0 && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-4 p-3 bg-muted/50 rounded-lg">
                <div>
                  <div className="text-sm text-muted-foreground">Totaal Dagstaten</div>
                  <div className="text-2xl font-bold">{previewTimesheets.length}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Totaal Uren</div>
                  <div className="text-2xl font-bold">{totalPreviewHours.toFixed(1)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="text-2xl font-bold">
                    {allLocked ? (
                      <Badge className="bg-success text-success-foreground">
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Klaar
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-warning text-warning-foreground">
                        {previewTimesheets.filter(ts => ts.status === 'LOCKED').length} / {previewTimesheets.length} Goedgekeurd
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Timesheet list - Grouped by status */}
              <div className="space-y-6">
                {/* Unlocked timesheets first (if any) */}
                {previewTimesheets.filter(ts => ts.status === 'SUBMITTED').length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b">
                      <AlertTriangle className="h-5 w-5 text-orange-600" />
                      <h4 className="font-semibold text-orange-900">
                        Nog goed te keuren ({previewTimesheets.filter(ts => ts.status === 'SUBMITTED').length})
                      </h4>
                    </div>
                    {previewTimesheets
                      .filter(ts => ts.status === 'SUBMITTED')
                      .map((timesheet) => {
                        const isApproving = approvingIds.has(timesheet.id);

                        return (
                          <Card
                            key={timesheet.id}
                            className="p-4 border-l-4 border-l-orange-500 bg-orange-50/50 hover:shadow-md transition-shadow"
                          >
                            <div className="space-y-3">
                              {/* Header */}
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Calendar className="h-5 w-5 text-orange-600" />
                                    <span className="font-semibold text-lg">
                                      {format(new Date(timesheet.date), 'EEEE d MMMM', { locale: nl })}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                    <div className="flex items-center gap-1">
                                      <Users className="h-4 w-4" />
                                      <span>{timesheet.foreman_name}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <Building2 className="h-4 w-4" />
                                      <span>{timesheet.location_name}</span>
                                    </div>
                                  </div>
                                </div>
                                <Badge
                                  variant="outline"
                                  className="bg-orange-100 text-orange-900 border-orange-300 cursor-pointer hover:bg-orange-200 transition-colors px-4 py-2"
                                  onClick={() => handleApproveTimesheet(timesheet.id)}
                                >
                                  {isApproving ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Bezig met goedkeuren...
                                    </>
                                  ) : (
                                    <>
                                      <AlertTriangle className="h-4 w-4 mr-2" />
                                      Klik om goed te keuren
                                    </>
                                  )}
                                </Badge>
                              </div>

                              {/* Stats */}
                              <div className="flex items-center gap-6 pt-2 border-t border-orange-200">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-orange-600" />
                                  <span className="text-sm font-medium">{timesheet.total_entries}</span>
                                  <span className="text-sm text-muted-foreground">
                                    medewerker{timesheet.total_entries !== 1 ? 's' : ''}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Clock className="h-4 w-4 text-orange-600" />
                                  <span className="text-sm font-medium">{timesheet.total_hours.toFixed(1)}</span>
                                  <span className="text-sm text-muted-foreground">uren</span>
                                </div>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                  </div>
                )}

                {/* Locked timesheets */}
                {previewTimesheets.filter(ts => ts.status === 'LOCKED').length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <h4 className="font-semibold text-green-900">
                        Goedgekeurd ({previewTimesheets.filter(ts => ts.status === 'LOCKED').length})
                      </h4>
                    </div>
                    {previewTimesheets
                      .filter(ts => ts.status === 'LOCKED')
                      .map((timesheet) => (
                        <Card
                          key={timesheet.id}
                          className="p-4 border-l-4 border-l-green-500 bg-green-50/30 hover:shadow-sm transition-shadow"
                        >
                          <div className="space-y-2">
                            {/* Header */}
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Calendar className="h-4 w-4 text-green-600" />
                                  <span className="font-medium">
                                    {format(new Date(timesheet.date), 'EEEE d MMMM', { locale: nl })}
                                  </span>
                                  <Badge className="bg-green-600 text-white text-xs">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Goedgekeurd
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    <span>{timesheet.foreman_name}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Building2 className="h-3 w-3" />
                                    <span>{timesheet.location_name}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    <span>{timesheet.total_entries} medewerker{timesheet.total_entries !== 1 ? 's' : ''}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    <span>{timesheet.total_hours.toFixed(1)}u</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
};

export default WeeklyStatementGenerator;
