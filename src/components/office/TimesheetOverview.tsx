import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, Users, Wrench, Check, Euro, RefreshCw, Building2 } from 'lucide-react';
import { format } from 'date-fns';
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

const TimesheetOverview = () => {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lockingIds, setLockingIds] = useState<Set<string>>(new Set());

  const canViewCosts = userRole && ['OFFICE', 'ADMIN'].includes(userRole);

  useEffect(() => {
    fetchTimesheets();
  }, []);

  const fetchTimesheets = async () => {
    setLoading(true);
    setError(null);

    try {
      // Query met volledige details en JOINs
      const { data, error: queryError } = await supabase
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
        `)
        .eq('status', 'SUBMITTED')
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

      // Transform en verrijk data
      const processedData = await Promise.all(
        data.map(async (ts: any) => {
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

          // Process timesheet entries
          if (ts.timesheet_entries && Array.isArray(ts.timesheet_entries)) {
            timesheet.timesheet_entries = await Promise.all(
              ts.timesheet_entries.map(async (entry: any) => {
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
                };

                // Calculate costs voor OFFICE/ADMIN
                if (canViewCosts && functionData?.id && projectData?.id) {
                  try {
                    const { data: rate } = await supabase.rpc('get_function_rate', {
                      _function_id: functionData.id,
                      _project_id: projectData.id,
                      _rate_date: ts.date,
                    });

                    if (rate) {
                      processedEntry.rate_hour = rate;
                      processedEntry.total_cost = entry.hours_decimal * rate;
                    }
                  } catch (err) {
                    console.warn('Failed to fetch rate for entry:', err);
                  }
                }

                return processedEntry;
              })
            );
          }

          // Process machine usage
          if (ts.machine_usage && Array.isArray(ts.machine_usage)) {
            timesheet.machine_usage = await Promise.all(
              ts.machine_usage.map(async (usage: any) => {
                const machineData = usage.machine;

                const processedUsage: MachineUsage = {
                  machine: {
                    id: machineData?.id || '',
                    name: machineData?.name || 'Onbekend',
                  },
                  qty_hours: usage.qty_hours || 0,
                  qty_days: usage.qty_days || 0,
                };

                // Calculate costs voor OFFICE/ADMIN
                if (canViewCosts && machineData?.id && projectData?.id) {
                  try {
                    const { data: rates } = await supabase.rpc('get_machine_rate', {
                      _machine_id: machineData.id,
                      _project_id: projectData.id,
                      _rate_date: ts.date,
                    });

                    if (rates && rates.length > 0) {
                      const rateData = rates[0];
                      processedUsage.rate_hour = rateData.rate_hour || 0;
                      processedUsage.rate_day = rateData.rate_day || 0;

                      const hourCost = usage.qty_hours * (rateData.rate_hour || 0);
                      const dayCost = usage.qty_days * (rateData.rate_day || 0);
                      processedUsage.total_cost = hourCost + dayCost;
                    }
                  } catch (err) {
                    console.warn('Failed to fetch rate for machine:', err);
                  }
                }

                return processedUsage;
              })
            );
          }

          return timesheet;
        })
      );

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
        title: 'Dagstaat vergrendeld',
        description: 'De dagstaat is vergrendeld voor verdere verwerking',
      });

      // Update local state
      setTimesheets((prev) =>
        prev.map((ts) => (ts.id === id ? { ...ts, status: 'LOCKED' as TimesheetStatus } : ts))
      );
    } catch (err: any) {
      console.error('Error locking timesheet:', err);
      toast({
        title: 'Fout bij vergrendelen',
        description: err.message || 'Kon dagstaat niet vergrendelen',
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
        return <Badge className="bg-success text-success-foreground">Vergrendeld</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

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
    return (
      <EmptyState
        icon={Calendar}
        title="Geen ingediende dagstaten"
        description="Er zijn momenteel geen dagstaten met status 'SUBMITTED' om te verwerken."
        action={{
          label: 'Vernieuwen',
          onClick: fetchTimesheets,
        }}
      />
    );
  }

  // Success - show timesheets
  return (
    <div className="space-y-4">
      {/* Header met refresh button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {timesheets.length} ingediende dagstaat{timesheets.length !== 1 ? 'en' : ''}
        </p>
        <Button variant="outline" size="sm" onClick={fetchTimesheets}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Vernieuwen
        </Button>
      </div>

      {/* Timesheet cards */}
      {timesheets.map((timesheet) => (
        <Card key={timesheet.id} className="hover:shadow-medium transition-shadow">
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
                {timesheet.status === 'SUBMITTED' && (
                  <Button
                    size="sm"
                    onClick={() => handleLock(timesheet.id)}
                    disabled={lockingIds.has(timesheet.id)}
                  >
                    <Check className="h-4 w-4 mr-1" aria-hidden="true" />
                    {lockingIds.has(timesheet.id) ? 'Bezig...' : 'Vergrendelen'}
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
                          {entry.staff.zzp && (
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
    </div>
  );
};

export default TimesheetOverview;
