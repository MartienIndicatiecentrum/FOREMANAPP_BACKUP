import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, Users, Wrench, Check, Euro, RefreshCw, Building2, ChevronDown, ChevronRight, ChevronUp, Receipt, CheckCheck } from 'lucide-react';
import { format, getWeek, getYear, startOfWeek } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  fetchForemanTimesheets,
  updateTimesheetStatus,
} from '@/lib/api';
import { supabase } from '@/integrations/supabase/client';
import type { TimesheetWithDetails, TimesheetStatus } from '@/lib/types';
import TimesheetDetail from '@/components/foreman/TimesheetDetail';
import { checkAutoNavigate } from '@/lib/workflow-navigator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';

interface TimesheetEntry {
  staff: {
    full_name: string;
    zzp?: string | null;
    zzp_company_name?: string | null;
  };
  function: { label: string; id: string };
  hours_decimal: number;
  rate_hour?: number;
  total_cost?: number;
}

interface MachineUsage {
  machine: { name: string; id: string };
  qty_hours: number;
  qty_days: number;
  rate_hour?: number;
  rate_day?: number;
  total_cost?: number;
}

interface Timesheet {
  id: string;
  date: string;
  status: TimesheetStatus;
  notes: string | null;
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

interface WeekProjectGroup {
  projectId: string;
  projectName: string;
  clientName: string;
  year: number;
  weekNumber: number;
  weekStart: Date;
  weekEnd: Date;
  timesheets: Timesheet[];
  totalHours: number;
  totalCost: number;
}

interface TimesheetOverviewProps {
  onNavigateToStatements?: (projectId: string, year: number, weekNumber: number) => void;
  workflowContext?: { timesheetId?: string } | null;
}

const TimesheetOverview = ({ onNavigateToStatements, workflowContext }: TimesheetOverviewProps) => {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lockingIds, setLockingIds] = useState<Set<string>>(new Set());
  const [selectedTimesheetId, setSelectedTimesheetId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<'SUBMITTED' | 'LOCKED' | 'ALL'>('SUBMITTED');

  const canViewCosts = userRole && ['OFFICE', 'ADMIN'].includes(userRole);

  useEffect(() => {
    fetchTimesheets();
  }, [statusFilter]);

  // Auto-open timesheet detail when navigating from workflow
  useEffect(() => {
    if (workflowContext?.timesheetId && timesheets.length > 0) {
      const timesheetExists = timesheets.some(ts => ts.id === workflowContext.timesheetId);
      if (timesheetExists) {
        console.log('🧭 Auto-opening timesheet from workflow:', workflowContext.timesheetId);
        handleViewDetails(workflowContext.timesheetId);
      } else {
        console.warn('🧭 Timesheet from workflow not found in current list:', workflowContext.timesheetId);
        toast({
          title: 'Dagstaat niet gevonden',
          description: 'De ingediende dagstaat staat mogelijk in een andere filter-categorie.',
          variant: 'default',
        });
      }
    }
  }, [workflowContext, timesheets]);

  const fetchTimesheets = async () => {
    setLoading(true);
    setError(null);

    try {
      // Query met volledige details en JOINs
      let query = supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          foreman_id,
          location_id,
          foreman:staff!timesheets_foreman_id_fkey(full_name),
          location:locations(
            name,
            project:projects(
              id,
              name,
              client:clients(name)
            )
          ),
          timesheet_entries!timesheet_entries_timesheet_id_fkey(
            id,
            staff_id,
            function_id,
            hours_decimal,
            staff(full_name, zzp, zzp_company_name),
            function:functions(id, label)
          ),
          machine_usage!machine_usage_timesheet_id_fkey(
            id,
            machine_id,
            qty_hours,
            qty_days,
            machine:machines(id, name)
          )
        `);

      // Apply status filter based on selected tab
      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      } else {
        // For 'ALL', show both SUBMITTED and LOCKED
        query = query.in('status', ['SUBMITTED', 'LOCKED']);
      }

      const { data, error: queryError } = await query
        .order('date', { ascending: false })
        .limit(50);

      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      if (!data || data.length === 0) {
        setTimesheets([]);
        setLoading(false);
        return;
      }

      // Transform data WITHOUT fetching rates (for performance)
      // Rates can be fetched on-demand when viewing details
      const processedData = data.map((ts: any) => {
        // Map data met aliases
        const foremanData = ts.foreman;
        const locationData = ts.location;
        const projectData = locationData?.project;
        const clientData = projectData?.client;

        const timesheet: Timesheet = {
          id: ts.id,
          date: ts.date,
          status: ts.status as TimesheetStatus,
          notes: ts.notes,
          foreman: {
            full_name: foremanData?.full_name || 'Onbekend',
          },
          location: {
            name: locationData?.name || 'Onbekend',
            project: {
              id: projectData?.id || '',
              name: projectData?.name || 'Onbekend',
              client: {
                name: clientData?.name || 'Onbekend',
              },
            },
          },
          timesheet_entries: [],
          machine_usage: [],
        };

        // Process timesheet entries (without rate fetching for performance)
        if (ts.timesheet_entries && Array.isArray(ts.timesheet_entries)) {
          timesheet.timesheet_entries = ts.timesheet_entries.map((entry: any) => {
            const staffData = entry.staff;
            const functionData = entry.function;

            const processedEntry: TimesheetEntry = {
              staff: {
                full_name: staffData?.full_name || 'Onbekend',
                zzp: staffData?.zzp || null,
                zzp_company_name: staffData?.zzp_company_name || null,
              },
              function: {
                id: functionData?.id || '',
                label: functionData?.label || 'Onbekend',
              },
              hours_decimal: entry.hours_decimal || 0,
              // Rates will be 0 for now - can be loaded on detail view
              rate_hour: 0,
              total_cost: 0,
            };

            return processedEntry;
          });
        }

        // Process machine usage (without rate fetching for performance)
        if (ts.machine_usage && Array.isArray(ts.machine_usage)) {
          timesheet.machine_usage = ts.machine_usage.map((usage: any) => {
            const machineData = usage.machine;

            const processedUsage: MachineUsage = {
              machine: {
                id: machineData?.id || '',
                name: machineData?.name || 'Onbekend',
              },
              qty_hours: usage.qty_hours || 0,
              qty_days: usage.qty_days || 0,
              // Rates will be 0 for now - can be loaded on detail view
              rate_hour: 0,
              rate_day: 0,
              total_cost: 0,
            };

            return processedUsage;
          });
        }

        return timesheet;
      });

      setTimesheets(processedData);
    } catch (err: any) {
      console.error('Error fetching timesheets:', err);
      setError(err.message || 'Kon dagstaten niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon dagstaten niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLock = async (id: string) => {
    // Prevent double-locking
    if (lockingIds.has(id)) return;

    setLockingIds((prev) => new Set(prev).add(id));

    try {
      await updateTimesheetStatus(id, 'LOCKED');

      toast({
        title: 'Dagstaat goedgekeurd',
        description: 'De dagstaat is goedgekeurd voor verdere verwerking',
      });

      // Update local state
      setTimesheets((prev) =>
        prev.map((ts) => (ts.id === id ? { ...ts, status: 'LOCKED' as TimesheetStatus } : ts))
      );

      // Trigger workflow navigation to statements tab
      checkAutoNavigate('timesheet_approved', 'office_timesheets', navigate);
    } catch (err: any) {
      console.error('Error locking timesheet:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Kon dagstaat niet goedkeuren',
        variant: 'destructive',
      });
    } finally {
      setLockingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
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

  const getStatusBadge = (status: TimesheetStatus) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'SUBMITTED':
        return <Badge className="bg-warning text-warning-foreground">Te Verwerken</Badge>;
      case 'LOCKED':
        return <Badge className="bg-success text-success-foreground">Goedgekeurd</Badge>;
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

  // Group timesheets by project and week
  const groupTimesheetsByWeekAndProject = (): WeekProjectGroup[] => {
    const groups = new Map<string, WeekProjectGroup>();

    timesheets.forEach((timesheet) => {
      const date = new Date(timesheet.date);
      const weekNumber = getWeek(date, { locale: nl });
      const year = getYear(date);
      const projectId = timesheet.location.project.id;

      // Create unique key for grouping
      const groupKey = `${projectId}-${year}-${weekNumber}`;

      if (!groups.has(groupKey)) {
        // Calculate week start (Monday) and end (Sunday)
        const jan4 = new Date(year, 0, 4);
        const daysFromWeek1 = (weekNumber - 1) * 7;
        const week1Monday = new Date(jan4);
        week1Monday.setDate(jan4.getDate() - jan4.getDay() + 1);
        const weekStart = new Date(week1Monday);
        weekStart.setDate(week1Monday.getDate() + daysFromWeek1);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        groups.set(groupKey, {
          projectId,
          projectName: timesheet.location.project.name,
          clientName: timesheet.location.project.client.name,
          year,
          weekNumber,
          weekStart,
          weekEnd,
          timesheets: [],
          totalHours: 0,
          totalCost: 0,
        });
      }

      const group = groups.get(groupKey)!;
      group.timesheets.push(timesheet);

      // Calculate totals
      timesheet.timesheet_entries.forEach((entry) => {
        group.totalHours += entry.hours_decimal;
        if (canViewCosts && entry.total_cost) {
          group.totalCost += entry.total_cost;
        }
      });

      if (canViewCosts) {
        timesheet.machine_usage.forEach((usage) => {
          if (usage.total_cost) {
            group.totalCost += usage.total_cost;
          }
        });
      }
    });

    // Sort groups by date (newest first)
    return Array.from(groups.values()).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.weekNumber - a.weekNumber;
    });
  };

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) {
        next.delete(groupKey);
      } else {
        next.add(groupKey);
      }
      return next;
    });
  };

  const calculateWeekDates = (year: number, week: number) => {
    const jan4 = new Date(year, 0, 4);
    const daysFromWeek1 = (week - 1) * 7;
    const week1Monday = startOfWeek(jan4, { weekStartsOn: 1, locale: nl });
    const targetMonday = new Date(week1Monday);
    targetMonday.setDate(week1Monday.getDate() + daysFromWeek1);
    const targetSunday = new Date(targetMonday);
    targetSunday.setDate(targetMonday.getDate() + 6);

    return {
      weekStart: format(targetMonday, 'yyyy-MM-dd'),
      weekEnd: format(targetSunday, 'yyyy-MM-dd'),
    };
  };

  const generateWorkOrder = async (statementId: string) => {
    try {
      console.log('🔨 Auto-generating work order for statement:', statementId);

      // Get the weekly statement details with client_id
      const { data: statement, error: fetchError } = await supabase
        .from('weekly_statements')
        .select(`
          id,
          project_id,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          projects!inner(
            client_id
          )
        `)
        .eq('id', statementId)
        .single();

      if (fetchError || !statement) {
        throw new Error(fetchError?.message || 'Kon afrekenstaat niet ophalen');
      }

      // Extract client_id from nested projects object
      const clientId = (statement.projects as any)?.client_id;
      if (!clientId) {
        throw new Error('Geen klant gekoppeld aan dit project');
      }

      // Check if work order already exists
      const { data: existingWorkOrder } = await supabase
        .from('work_orders')
        .select('id, work_order_number')
        .eq('weekly_statement_id', statementId)
        .maybeSingle();

      if (existingWorkOrder) {
        console.log('⚠️ Work order already exists:', existingWorkOrder.work_order_number);
        return existingWorkOrder.id;
      }

      // Generate work order number
      const { data: woNumber, error: numberError } = await supabase
        .rpc('generate_work_order_number');

      if (numberError || !woNumber) {
        throw new Error(numberError?.message || 'Kon opdrachtbon nummer niet genereren');
      }

      // Create work order
      const { data: workOrder, error: insertError } = await supabase
        .from('work_orders')
        .insert({
          weekly_statement_id: statementId,
          work_order_number: woNumber,
          status: 'DRAFT',
          project_id: statement.project_id,
          client_id: clientId,
          total_costs: statement.total_costs,
          btw_percentage: statement.btw_percentage,
          btw_amount: statement.btw_amount,
          total_including_btw: statement.total_including_btw,
        })
        .select()
        .single();

      if (insertError) {
        throw new Error(insertError.message);
      }

      console.log('✅ Work order created:', woNumber);
      return workOrder.id;
    } catch (error: any) {
      console.error('Error generating work order:', error);
      throw error;
    }
  };

  const generateWeeklyStatement = async (group: WeekProjectGroup) => {
    try {
      const { weekStart, weekEnd } = calculateWeekDates(group.year, group.weekNumber);

      console.log('📊 Auto-generating weekly statement:', {
        project: group.projectName,
        year: group.year,
        week: group.weekNumber,
        weekStart,
        weekEnd,
      });

      // Check if statement already exists
      const { data: existing } = await supabase
        .from('weekly_statements')
        .select('id')
        .eq('project_id', group.projectId)
        .eq('year', group.year)
        .eq('week_number', group.weekNumber)
        .single();

      if (existing) {
        console.log('⚠️ Weekly statement already exists, skipping creation');
        return existing.id;
      }

      // Fetch locations for this project
      const { data: locations, error: locationsError } = await supabase
        .from('locations')
        .select('id')
        .eq('project_id', group.projectId);

      if (locationsError) throw locationsError;

      const locationIds = locations?.map(l => l.id) || [];

      if (locationIds.length === 0) {
        throw new Error('Geen locaties gevonden voor dit project');
      }

      // Fetch locked timesheets
      const { data: timesheets, error: timesheetsError } = await supabase
        .from('timesheets')
        .select('id, date, location_id')
        .in('location_id', locationIds)
        .gte('date', weekStart)
        .lte('date', weekEnd)
        .eq('status', 'LOCKED');

      if (timesheetsError) throw timesheetsError;

      if (!timesheets || timesheets.length === 0) {
        throw new Error('Geen goedgekeurde dagstaten gevonden');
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

      // Fetch machine usage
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
            totalHours += entry.hours_decimal || 0;

            if (entry.function_id) {
              try {
                const isZzp = entry.staff?.zzp === 'true' || entry.staff?.zzp === true;
                const { data: rate, error: rateError } = await supabase.rpc('get_hourly_rate', {
                  p_function_id: entry.function_id,
                  p_is_zzp: isZzp,
                  p_scope: 'PROJECT',
                  p_scope_id: group.projectId,
                });

                if (!rateError && rate) {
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
                const originalTimesheet = timesheets.find(t => t.id === timesheet.id);
                const { data: rates } = await supabase.rpc('get_machine_rate', {
                  _machine_id: usage.machine_id,
                  _project_id: group.projectId,
                  _rate_date: originalTimesheet?.date,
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
          project_id: group.projectId,
          week_number: group.weekNumber,
          year: group.year,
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

      console.log('✅ Weekly statement created:', statement.id);
      return statement.id;
    } catch (error: any) {
      console.error('Error generating weekly statement:', error);
      throw error;
    }
  };

  const handleLockAll = async (group: WeekProjectGroup) => {
    const timesheetsToLock = group.timesheets.filter(ts => ts.status === 'SUBMITTED');

    if (timesheetsToLock.length === 0) {
      toast({
        title: 'Geen dagstaten om goed te keuren',
        description: 'Alle dagstaten zijn al goedgekeurd',
        variant: 'default',
      });
      return;
    }

    const idsToLock = timesheetsToLock.map(ts => ts.id);
    setLockingIds((prev) => {
      const next = new Set(prev);
      idsToLock.forEach(id => next.add(id));
      return next;
    });

    try {
      // Lock all timesheets in parallel
      await Promise.all(
        idsToLock.map(id => updateTimesheetStatus(id, 'LOCKED'))
      );

      toast({
        title: 'Dagstaten goedgekeurd',
        description: `${timesheetsToLock.length} dagstaten zijn goedgekeurd`,
      });

      // Update local state
      setTimesheets((prev) =>
        prev.map((ts) =>
          idsToLock.includes(ts.id)
            ? { ...ts, status: 'LOCKED' as TimesheetStatus }
            : ts
        )
      );

      // Auto-generate weekly statement and work order
      try {
        const statementId = await generateWeeklyStatement(group);
        toast({
          title: 'Weekstaat aangemaakt',
          description: `Weekstaat voor week ${group.weekNumber} is automatisch gegenereerd`,
        });

        // Auto-generate work order from the weekly statement
        try {
          await generateWorkOrder(statementId);
          toast({
            title: 'Opdrachtbon aangemaakt',
            description: 'De opdrachtbon is automatisch gegenereerd en staat klaar om te verzenden',
          });

          // Navigate directly to work orders tab to show the newly created work order
          navigate('/office', {
            state: { activeTab: 'workorders' },
            replace: false
          });

          console.log('✅ Navigating to work orders tab');
        } catch (workOrderError: any) {
          console.error('Error generating work order:', workOrderError);
          toast({
            title: 'Fout bij opdrachtbon',
            description: workOrderError.message || 'Weekstaat is aangemaakt maar opdrachtbon kon niet worden gegenereerd',
            variant: 'destructive',
          });
          // Navigate to statements tab on error
          navigate('/office', {
            state: { activeTab: 'statements' },
            replace: false
          });
        }
      } catch (statementError: any) {
        console.error('Error generating statement:', statementError);
        toast({
          title: 'Fout bij weekstaat',
          description: statementError.message || 'Kon weekstaat niet automatisch aanmaken',
          variant: 'destructive',
        });
        // Still navigate to statements tab so user can manually create
        checkAutoNavigate('timesheet_approved', 'office_timesheets', navigate);
      }
    } catch (err: any) {
      console.error('Error locking timesheets:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Kon niet alle dagstaten goedkeuren',
        variant: 'destructive',
      });
    } finally {
      setLockingIds((prev) => {
        const next = new Set(prev);
        idsToLock.forEach(id => next.delete(id));
        return next;
      });
    }
  };

  const handleCreateStatement = (group: WeekProjectGroup) => {
    if (onNavigateToStatements) {
      onNavigateToStatements(group.projectId, group.year, group.weekNumber);
    }
  };

  const groupedTimesheets = groupTimesheetsByWeekAndProject();

  // Loading state
  if (loading) {
    return <LoadingState message="Dagstaten laden..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        title="Fout bij laden dagstaten"
        message={error}
        onRetry={fetchTimesheets}
      />
    );
  }

  // Empty state
  if (timesheets.length === 0) {
    const emptyStateConfig = {
      SUBMITTED: {
        title: 'Geen ingediende dagstaten',
        description: 'Er zijn momenteel geen dagstaten met status "Te Verwerken".',
      },
      LOCKED: {
        title: 'Geen goedgekeurde dagstaten',
        description: 'Er zijn momenteel geen goedgekeurde dagstaten.',
      },
      ALL: {
        title: 'Geen dagstaten',
        description: 'Er zijn momenteel geen dagstaten.',
      },
    };

    const config = emptyStateConfig[statusFilter];

    return (
      <EmptyState
        icon={Calendar}
        title={config.title}
        description={config.description}
        action={{
          label: 'Vernieuwen',
          onClick: fetchTimesheets,
        }}
      />
    );
  }

  // Detail view - show selected timesheet details
  if (selectedTimesheetId) {
    return (
      <TimesheetDetail
        timesheetId={selectedTimesheetId}
        onBack={handleBackToList}
        showApproveButton={true}
        onApproved={handleBackToList}
      />
    );
  }

  // Success - show timesheets grouped by week and project
  return (
    <div className="space-y-4">
      {/* Status Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'SUBMITTED' | 'LOCKED' | 'ALL')}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="SUBMITTED">Te Verwerken</TabsTrigger>
            <TabsTrigger value="LOCKED">Goedgekeurd</TabsTrigger>
            <TabsTrigger value="ALL">Alle</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" onClick={fetchTimesheets}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Vernieuwen
          </Button>
        </div>

        <TabsContent value={statusFilter} className="mt-0">
          {/* Header with counts */}
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              {timesheets.length} dagstaat{timesheets.length !== 1 ? 'en' : ''} in {groupedTimesheets.length} week{groupedTimesheets.length !== 1 ? 'en' : ''}
            </p>
          </div>

      {/* Grouped timesheets by week and project */}
      {groupedTimesheets.map((group) => {
        const groupKey = `${group.projectId}-${group.year}-${group.weekNumber}`;
        const isExpanded = expandedGroups.has(groupKey);
        const allLocked = group.timesheets.every(ts => ts.status === 'LOCKED');
        const hasUnlocked = group.timesheets.some(ts => ts.status === 'SUBMITTED');

        return (
          <Card key={groupKey} className="shadow-medium">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-4">
                <Collapsible
                  open={isExpanded}
                  onOpenChange={() => toggleGroup(groupKey)}
                  className="flex-1"
                >
                  <CollapsibleTrigger className="flex items-center gap-2 hover:text-primary transition-colors w-full text-left">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="h-5 w-5 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2 flex-wrap">
                        <Calendar className="h-5 w-5 text-primary" />
                        <span>Week {group.weekNumber} - {group.year}</span>
                        <span className="text-sm font-normal text-muted-foreground">
                          ({format(group.weekStart, 'd MMM', { locale: nl })} - {format(group.weekEnd, 'd MMM yyyy', { locale: nl })})
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Building2 className="h-4 w-4" />
                        <span>{group.clientName} - {group.projectName}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <Badge variant="outline">
                          {group.timesheets.length} dagsta{group.timesheets.length !== 1 ? 'ten' : 'at'}
                        </Badge>
                        <span className="text-muted-foreground">
                          {group.totalHours.toFixed(1)} uren
                        </span>
                        {canViewCosts && (
                          <span className="font-semibold text-primary">
                            {formatCurrency(group.totalCost)}
                          </span>
                        )}
                        {allLocked && (
                          <Badge className="bg-success text-success-foreground">
                            <CheckCheck className="h-3 w-3 mr-1" />
                            Goedgekeurd
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent className="mt-4 space-y-3">
                    {group.timesheets.map((timesheet) => (
                      <Card
                        key={timesheet.id}
                        className="hover:shadow-md transition-shadow cursor-pointer bg-muted/30"
                        onClick={() => handleViewDetails(timesheet.id)}
                      >
          <CardContent className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-semibold">
                    {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    - Voorman: {timesheet.foreman.full_name}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {timesheet.location.project.client.name} - {timesheet.location.project.name} -{' '}
                    {timesheet.location.name}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(timesheet.status)}
                {timesheet.status === 'SUBMITTED' && statusFilter !== 'LOCKED' && (
                  <Button
                    size="default"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLock(timesheet.id);
                    }}
                    disabled={lockingIds.has(timesheet.id)}
                    className="whitespace-nowrap"
                  >
                    <Check className="h-4 w-4 mr-2" aria-hidden="true" />
                    {lockingIds.has(timesheet.id) ? 'Bezig...' : 'Keur goed'}
                  </Button>
                )}
              </div>
            </div>

            {/* Content - Entries & Machines */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {/* Medewerkers */}
              <div>
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span className="font-medium">
                    Medewerkers ({timesheet.timesheet_entries.length})
                  </span>
                </div>
                <div className="space-y-1 pl-6">
                  {timesheet.timesheet_entries.map((entry, idx) => (
                    <div key={idx} className="flex justify-between items-start gap-2">
                      <div className="text-xs flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium">{entry.staff.full_name}</span>
                          {entry.staff.zzp === 'true' && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 gap-0.5">
                              <Building2 className="h-2.5 w-2.5" />
                              ZZP
                            </Badge>
                          )}
                        </div>
                        <span className="text-muted-foreground"> - {entry.function.label}</span>
                        <span className="text-muted-foreground"> ({entry.hours_decimal}u)</span>
                      </div>
                      {canViewCosts &&
                        entry.total_cost !== null &&
                        entry.total_cost !== undefined && (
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

              {/* Materieel */}
              {timesheet.machine_usage.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                    <span className="font-medium">
                      Materieel ({timesheet.machine_usage.length})
                    </span>
                  </div>
                  <div className="space-y-1 pl-6">
                    {timesheet.machine_usage.map((usage, idx) => (
                      <div key={idx} className="flex justify-between items-start gap-2">
                        <div className="text-xs flex-1">
                          <span className="font-medium">{usage.machine.name}</span>
                          {usage.qty_hours > 0 && (
                            <span className="text-muted-foreground"> ({usage.qty_hours}u)</span>
                          )}
                          {usage.qty_days > 0 && (
                            <span className="text-muted-foreground"> ({usage.qty_days}d)</span>
                          )}
                        </div>
                        {canViewCosts &&
                          usage.total_cost !== null &&
                          usage.total_cost !== undefined && (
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

            {/* Totaal */}
            {canViewCosts && (
              <div className="mt-4 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Euro className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Totaal dagstaat</span>
                  </div>
                  <div className="text-lg font-bold text-primary">
                    {formatCurrency(calculateTimesheetTotal(timesheet))}
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            {timesheet.notes && (
              <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                {timesheet.notes}
              </div>
            )}
          </CardContent>
        </Card>
                    ))}
                  </CollapsibleContent>
                </Collapsible>

                {/* Batch action buttons */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  {hasUnlocked && statusFilter !== 'LOCKED' && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleGroup(groupKey)}
                            className="whitespace-nowrap"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="h-4 w-4 mr-1" />
                                Sluiten
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-4 w-4 mr-1" />
                                Open
                              </>
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{isExpanded ? 'Sluit de lijst met dagstaten' : 'Open de lijst om individuele dagstaten goed te keuren'}</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLockAll(group)}
                            disabled={lockingIds.size > 0}
                            className="whitespace-nowrap"
                          >
                            <CheckCheck className="h-4 w-4 mr-1" />
                            Keur alles goed
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Keur alle {group.timesheets.filter(ts => ts.status === 'SUBMITTED').length} dagstaten van deze week in één keer goed</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                  {allLocked && onNavigateToStatements && statusFilter !== 'SUBMITTED' && (
                    <Button
                      size="sm"
                      onClick={() => handleCreateStatement(group)}
                      className="whitespace-nowrap"
                    >
                      <Receipt className="h-4 w-4 mr-1" />
                      Maak Afrekenstaat
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>
        );
      })}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TimesheetOverview;
