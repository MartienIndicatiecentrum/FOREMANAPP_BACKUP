import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, LogOut, Calendar, User, Clock, CheckCircle, XCircle, Loader2, FileSignature } from 'lucide-react';
import { generateWorkOrderNumber } from '@/lib/work-order-utils';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { useToast } from '@/hooks/use-toast';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import { isProduction } from '@/lib/test-mode';

interface OvertimeHours {
  id: string;
  overtime_type: 'weekdag' | 'zaterdag' | 'zondag' | 'feestdag';
  day: string;
  hours: number;
  minutes: number;
  qty_hours: number;
  qty_days: number;
  notes: string | null;
}

interface MachineUsage {
  id: string;
  machine_id: string;
  qty_hours: number;
  qty_days: number;
  notes: string | null;
  machines: {
    name: string;
    unit: 'HOUR' | 'DAY';
  };
  rate_card?: {
    rate?: number;
    rate_hour?: number;
    rate_day?: number;
  } | null;
}

interface RateCard {
  rate: number;
  rate_hour?: number;
  rate_day?: number;
}

interface TimesheetEntry {
  id: string;
  staff_id: string;
  function_id: string;
  regular_hours: number;
  overtime_hours: number;
  notes: string;
  custom_hourly_rate: number | null;
  staff: {
    name: string;
    hourly_rate: number | null;
  };
  functions: {
    name: string;
  };
  overtime_hours_details?: OvertimeHours[];
  machine_usage?: MachineUsage[];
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
    name: string;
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

// Helper functions for cost calculations
const getEffectiveHourlyRate = (entry: TimesheetEntry): number | null => {
  // Use custom_hourly_rate if available, otherwise fall back to staff.hourly_rate
  return entry.custom_hourly_rate ?? entry.staff?.hourly_rate ?? null;
};

const getOvertimeMultiplier = (overtimeType: string): number => {
  switch (overtimeType) {
    case 'weekdag':
      return 1.5; // 150%
    case 'zaterdag':
      return 1.75; // 175%
    case 'zondag':
    case 'feestdag':
      return 2.0; // 200%
    default:
      return 1.5;
  }
};

const calculateRegularHoursCost = (hours: number, hourlyRate: number | null): number => {
  if (!hourlyRate) return 0;
  return hours * hourlyRate;
};

const calculateOvertimeCost = (
  overtimeDetails: OvertimeHours[],
  baseHourlyRate: number | null
): number => {
  if (!baseHourlyRate) return 0;

  return overtimeDetails.reduce((total, overtime) => {
    const multiplier = getOvertimeMultiplier(overtime.overtime_type);
    const hours = overtime.qty_hours || 0;
    // Calculate base pay + overtime premium
    // multiplier represents total rate (e.g., 1.5 = 150%), so premium is (multiplier - 1)
    const basePay = hours * baseHourlyRate;
    const overtimePremium = basePay * (multiplier - 1);
    return total + basePay + overtimePremium;
  }, 0);
};

const calculateMachineCost = (machineUsage: MachineUsage[]): number => {
  return machineUsage.reduce((total, machine) => {
    // Use rate_card if available, otherwise use fallback rates
    const rateCard = machine.rate_card;
    const hourlyRate = rateCard?.rate_hour || rateCard?.rate || 50; // Fallback to €50/hour
    const dailyRate = rateCard?.rate_day || rateCard?.rate || 400;  // Fallback to €400/day

    // Calculate cost based on what data is available
    let cost = 0;
    
    if (machine.qty_hours > 0) {
      // If hours are specified, use hourly rate
      cost += machine.qty_hours * hourlyRate;
    }
    
    if (machine.qty_days > 0) {
      // If days are specified, use daily rate
      cost += machine.qty_days * dailyRate;
    }
    
    // If machine unit is DAY but only hours are provided, convert hours to days
    if (machine.machines.unit === 'DAY' && machine.qty_hours > 0 && machine.qty_days === 0) {
      // Convert hours to days (assuming 8 hours per day) and use daily rate
      const daysFromHours = machine.qty_hours / 8;
      cost = daysFromHours * dailyRate;
    }
    
    return total + cost;
  }, 0);
};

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
          staff:foreman_id(name),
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
            custom_hourly_rate,
            staff(name, hourly_rate),
            functions(name)
          )
        `)
        .eq('id', timesheetId)
        .single();

      if (fetchError) throw fetchError;
      if (!data) throw new Error('Dagstaat niet gevonden');

      // Fetch overtime hours for all entries
      const { data: overtimeData, error: overtimeError } = await supabase
        .from('overtime_hours')
        .select('*')
        .eq('timesheet_id', timesheetId);

      if (overtimeError) {
        console.error('Error fetching overtime hours:', overtimeError);
      } else {
        console.log('✅ Fetched overtime hours:', overtimeData?.length || 0, 'records');
        if (overtimeData && overtimeData.length > 0) {
          console.log('Overtime sample:', overtimeData[0]);
        }
      }

      // Fetch machine usage for all entries
      const { data: machineData } = await supabase
        .from('machine_usage')
        .select(`
          id,
          machine_id,
          timesheet_entry_id,
          qty_hours,
          qty_days,
          notes,
          machines(name, unit)
        `)
        .eq('timesheet_id', timesheetId);

      // Fetch rate cards for machines
      const machineIds = machineData?.map(m => m.machine_id).filter(Boolean) || [];
      let rateCardsMap: Record<string, any> = {};

      if (machineIds.length > 0) {
        const projectId = data.locations?.projects?.id;
        const clientId = (data.locations?.projects as any)?.clients?.id;

        // Build OR conditions safely - avoid null/undefined values in OR query
        let orConditions: string[] = ['scope.eq.GLOBAL'];
        
        if (projectId) {
          orConditions.push(`project_id.eq.${projectId}`);
        }
        if (clientId) {
          orConditions.push(`client_id.eq.${clientId}`);
        }

        // Only fetch rate cards if we have conditions
        if (orConditions.length > 0) {
          try {
            const { data: rateCards, error: rateCardError } = await supabase
              .from('rate_cards')
              .select('*')
              .in('machine_id', machineIds)
              .or(orConditions.join(','))
              .eq('is_active', true);

            if (rateCardError) {
              console.warn('Error fetching rate cards:', rateCardError);
            } else if (rateCards) {
              // Build rate cards map with priority: PROJECT > CLIENT > GLOBAL
              machineIds.forEach(machineId => {
                const projectRate = projectId ? rateCards.find(rc => rc.machine_id === machineId && rc.project_id === projectId) : null;
                const clientRate = clientId ? rateCards.find(rc => rc.machine_id === machineId && rc.client_id === clientId) : null;
                const globalRate = rateCards.find(rc => rc.machine_id === machineId && rc.scope === 'GLOBAL');

                rateCardsMap[machineId] = projectRate || clientRate || globalRate || null;
              });
            }
          } catch (err) {
            console.warn('Error in rate cards fetch:', err);
          }
        }
      }

      // Attach overtime, machine data, and rate cards to entries
      if (data.timesheet_entries) {
        console.log('📋 Timesheet entries:', data.timesheet_entries.length);
        console.log('Entry IDs:', data.timesheet_entries.map((e: any) => e.id));
        
        data.timesheet_entries = data.timesheet_entries.map((entry: any) => {
          const matchingOvertime = overtimeData?.filter(ot => ot.timesheet_entry_id === entry.id) || [];
          console.log(`Entry ${entry.id} (${(entry.staff as any)?.name}): ${matchingOvertime.length} overtime records`);
          
          return {
            ...entry,
            overtime_hours_details: matchingOvertime,
            machine_usage: machineData?.filter(m => m.timesheet_entry_id === entry.id).map(m => ({
              ...m,
              rate_card: rateCardsMap[m.machine_id] || null
            })) || []
          };
        });
      }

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
    console.log('🔘 [TimesheetApproval] Approve button clicked');
    if (!timesheet) {
      console.error('❌ [TimesheetApproval] No timesheet data available');
      return;
    }

    console.log('✅ [TimesheetApproval] Starting approval process for timesheet:', timesheet.id);
    setApproving(true);

    try {
      // Step 1: Update timesheet status to APPROVED
      console.log('📝 [TimesheetApproval] Updating timesheet status to APPROVED...');
      const { error: updateError } = await supabase
        .from('timesheets')
        .update({
          status: 'APPROVED',
          approved_at: new Date().toISOString()
        })
        .eq('id', timesheet.id);

      if (updateError) {
        console.error('❌ [TimesheetApproval] Error updating timesheet:', updateError);
        throw updateError;
      }
      console.log('✅ [TimesheetApproval] Timesheet status updated successfully');

      // Step 2: Check if weekly statement exists for this week
      console.log('📅 [TimesheetApproval] Checking for weekly statement...');
      const timesheetDate = new Date(timesheet.date);
      const year = timesheetDate.getFullYear();
      const weekNumber = getWeekNumber(timesheetDate);
      console.log('📅 [TimesheetApproval] Year:', year, 'Week:', weekNumber);

      console.log('🔍 [TimesheetApproval] timesheet.locations exists:', !!timesheet.locations);
      console.log('🔍 [TimesheetApproval] timesheet.locations?.projects exists:', !!timesheet.locations?.projects);
      console.log('🔍 [TimesheetApproval] timesheet.locations?.projects?.id:', timesheet.locations?.projects?.id);
      
      const projectId = timesheet.locations?.projects?.id;
      console.log('📅 [TimesheetApproval] Project ID:', projectId);
      if (!projectId) {
        console.error('❌ [TimesheetApproval] No project ID found');
        throw new Error('Geen project gekoppeld aan deze locatie');
      }

      let weeklyStatementId: string;

      // Check for existing weekly statement
      console.log('🔍 [TimesheetApproval] Checking for existing weekly statement...');
      const { data: existingStatement, error: checkError } = await supabase
        .from('weekly_statements')
        .select('id')
        .eq('project_id', projectId)
        .eq('year', year)
        .eq('week_number', weekNumber)
        .maybeSingle();

      console.log('🔍 [TimesheetApproval] Existing statement:', existingStatement);
      console.log('🔍 [TimesheetApproval] Check error:', checkError);

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('❌ [TimesheetApproval] Error checking weekly statement:', checkError);
        throw checkError;
      }

      if (existingStatement) {
        console.log('✅ [TimesheetApproval] Using existing weekly statement:', existingStatement.id);
        weeklyStatementId = existingStatement.id;
      } else {
        console.log('📝 [TimesheetApproval] Creating new weekly statement...');
        // Create new weekly statement
        // Calculate totals from timesheet entries - including overtime and machine costs
        let totalHours = 0;
        let totalStaffCosts = 0;
        let totalMachineCosts = 0;

        for (const entry of timesheet.timesheet_entries) {
          totalHours += entry.regular_hours;

          // Calculate regular hours cost using custom or default hourly rate
          const hourlyRate = getEffectiveHourlyRate(entry) || 0;
          if (hourlyRate) {
            totalStaffCosts += entry.regular_hours * hourlyRate;
          }

          // Calculate overtime cost
          if (entry.overtime_hours_details && entry.overtime_hours_details.length > 0) {
            const overtimeCost = calculateOvertimeCost(
              entry.overtime_hours_details,
              hourlyRate
            );
            totalStaffCosts += overtimeCost;
          }

          // Calculate machine costs
          if (entry.machine_usage && entry.machine_usage.length > 0) {
            const machineCost = calculateMachineCost(entry.machine_usage);
            totalMachineCosts += machineCost;
          }
        }

        const totalCosts = totalStaffCosts + totalMachineCosts;

        const { data: newStatement, error: createError } = await supabase
          .from('weekly_statements')
          .insert({
            project_id: projectId,
            week_number: weekNumber,
            year,
            status: 'APPROVED',
            total_hours: totalHours,
            total_staff_costs: totalStaffCosts,
            total_machine_costs: totalMachineCosts,
            total_costs: totalCosts,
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

      // Generate work order number using utility function
      const woNumber = await generateWorkOrderNumber();

      // Create work order
      const { data: workOrderData, error: insertError } = await supabase
        .from('work_orders')
        .insert({
          weekly_statement_id: weeklyStatementId,
          work_order_number: woNumber,
          status: 'DRAFT',
          project_id: projectId,
          client_id: clientId,
          total_amount: statement.total_costs || statement.total_cost || 0,
        })
        .select('id')
        .single();

      if (insertError) throw insertError;
      if (!workOrderData) throw new Error('Kon opdrachtbon niet aanmaken');

      console.log('✅ [TimesheetApproval] Work order created successfully:', workOrderData.id);
      
      toast({
        title: 'Dagstaat goedgekeurd',
        description: `Dagstaat is goedgekeurd en opdrachtbon ${woNumber} is aangemaakt.`,
      });

      // Navigate to work order approval page
      console.log('🧭 [TimesheetApproval] Navigating to work order approval page:', `/work-order-approval/${workOrderData.id}`);
      navigate(`/work-order-approval/${workOrderData.id}`);
    } catch (err: any) {
      console.error('❌ [TimesheetApproval] Error in approveAndCreateWorkOrder:', err);
      console.error('❌ [TimesheetApproval] Error details:', JSON.stringify(err, null, 2));
      console.error('❌ [TimesheetApproval] Error message:', err.message);
      console.error('❌ [TimesheetApproval] Error code:', err.code);
      console.error('❌ [TimesheetApproval] Error details:', err.details);
      console.error('❌ [TimesheetApproval] Error hint:', err.hint);
      
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || err.details || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    } finally {
      console.log('🔚 [TimesheetApproval] Finally block - setting approving to false');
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

  const getTotalOvertimeHours = (): number => {
    if (!timesheet) return 0;
    return timesheet.timesheet_entries.reduce((sum, entry) => {
      const overtimeHours = entry.overtime_hours_details?.reduce((ot, detail) => ot + (detail.qty_hours || 0), 0) || 0;
      return sum + overtimeHours;
    }, 0);
  };

  const getTotalRegularCost = (): number => {
    if (!timesheet) return 0;
    return timesheet.timesheet_entries.reduce((sum, entry) => {
      const hourlyRate = getEffectiveHourlyRate(entry);
      const cost = calculateRegularHoursCost(entry.regular_hours, hourlyRate);
      return sum + cost;
    }, 0);
  };

  const getTotalOvertimeCost = (): number => {
    if (!timesheet) return 0;
    return timesheet.timesheet_entries.reduce((sum, entry) => {
      const hourlyRate = getEffectiveHourlyRate(entry);
      const cost = calculateOvertimeCost(
        entry.overtime_hours_details || [],
        hourlyRate
      );
      return sum + cost;
    }, 0);
  };

  const getTotalMachineCost = (): number => {
    if (!timesheet) return 0;
    return timesheet.timesheet_entries.reduce((sum, entry) => {
      const cost = calculateMachineCost(entry.machine_usage || []);
      return sum + cost;
    }, 0);
  };

  const getGrandTotal = (): number => {
    return getTotalRegularCost() + getTotalOvertimeCost() + getTotalMachineCost();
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
            <AppGuideDialog variant="office" />
            {!isProduction() && <TestModeMenu />}
            <PortalSwitcher variant="compact" />
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                console.log('🔓 [TimesheetApproval] Logout button clicked');
                try {
                  await signOut();
                } catch (error) {
                  console.error('🔓 [TimesheetApproval] Logout failed:', error);
                }
              }}
              aria-label="Uitloggen en terug naar inlogpagina"
            >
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
                <div className="mt-2 text-sm text-muted-foreground">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>Voorman: {(timesheet.staff as any)?.name}</span>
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
                </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-accent/10 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground mb-2 font-semibold">Uren Overzicht</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Reguliere uren:</span>
                    <span className="font-semibold">{getTotalHours().toFixed(2)}u</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Overuren:</span>
                    <span className="font-semibold">{getTotalOvertimeHours().toFixed(2)}u</span>
                  </div>
                  <div className="flex justify-between text-sm border-t pt-1">
                    <span>Aantal medewerkers:</span>
                    <span className="font-semibold">{timesheet.timesheet_entries.length}</span>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2 font-semibold">Kosten Overzicht</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Reguliere uren:</span>
                    <span className="font-semibold">€{getTotalRegularCost().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Overuren:</span>
                    <span className="font-semibold">€{getTotalOvertimeCost().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Machines & Materieel:</span>
                    <span className="font-semibold">€{getTotalMachineCost().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-1 text-primary">
                    <span>Totaal:</span>
                    <span>€{getGrandTotal().toFixed(2)}</span>
                  </div>
                </div>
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
                          <span className="font-semibold">{(entry.staff as any)?.name}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Functie: {(entry.functions as any)?.name}
                        </p>
                        {getEffectiveHourlyRate(entry) && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Uurloon: €{getEffectiveHourlyRate(entry)!.toFixed(2)}/u
                            {entry.custom_hourly_rate && (
                              <span className="ml-1 text-orange-600">(aangepast)</span>
                            )}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">{entry.regular_hours.toFixed(2)}u</p>
                        {getEffectiveHourlyRate(entry) && (
                          <p className="text-sm text-primary font-semibold">
                            €{calculateRegularHoursCost(entry.regular_hours, getEffectiveHourlyRate(entry)).toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>

                    {entry.notes && (
                      <div className="mt-2 p-2 bg-accent/10 rounded text-sm">
                        <p className="font-medium mb-1">Opmerkingen:</p>
                        <p className="text-muted-foreground">{entry.notes}</p>
                      </div>
                    )}

                    {/* Overtime hours display with details */}
                    {entry.overtime_hours_details && entry.overtime_hours_details.length > 0 && (
                      <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <p className="font-medium text-sm flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          Overuren Details
                        </p>
                        <div className="space-y-1 text-xs">
                          {entry.overtime_hours_details.map((overtime) => {
                            const multiplier = getOvertimeMultiplier(overtime.overtime_type);
                            const hourlyRate = getEffectiveHourlyRate(entry) || 0;
                            const hours = overtime.qty_hours || 0;
                            // Calculate: base pay + overtime premium
                            const basePay = hours * hourlyRate;
                            const overtimePremium = basePay * (multiplier - 1);
                            const cost = basePay + overtimePremium;
                            const typeLabels: Record<string, string> = {
                              weekdag: 'Weekdag (+50%)',
                              zaterdag: 'Zaterdag (+75%)',
                              zondag: 'Zondag (+100%)',
                              feestdag: 'Feestdag (+100%)'
                            };

                            return (
                              <div key={overtime.id} className="flex justify-between items-center">
                                <span className="text-muted-foreground">
                                  {overtime.day} - {typeLabels[overtime.overtime_type]}: {overtime.qty_hours.toFixed(2)}u
                                </span>
                                <span className="font-medium">€{cost.toFixed(2)}</span>
                              </div>
                            );
                          })}
                          <div className="pt-1 border-t border-orange-300 flex justify-between font-semibold">
                            <span>Totaal overuren:</span>
                            <span>€{calculateOvertimeCost(entry.overtime_hours_details, getEffectiveHourlyRate(entry)).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Machine usage display with details */}
                    {entry.machine_usage && entry.machine_usage.length > 0 && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="font-medium text-sm flex items-center gap-2 mb-2">
                          <Building2 className="h-4 w-4 text-blue-600" />
                          Machines & Materieel
                        </p>
                        <div className="space-y-1 text-xs">
                          {entry.machine_usage.map((machine) => {
                            const rateCard = machine.rate_card;
                            const hourlyRate = rateCard?.rate_hour || rateCard?.rate || 50;
                            const dailyRate = rateCard?.rate_day || rateCard?.rate || 400;

                            // Calculate cost and determine display logic
                            let cost = 0;
                            let displayText = '';
                            
                            if (machine.qty_hours > 0 && machine.qty_days > 0) {
                              // Both hours and days specified
                              const hoursCost = machine.qty_hours * hourlyRate;
                              const daysCost = machine.qty_days * dailyRate;
                              cost = hoursCost + daysCost;
                              displayText = `${machine.qty_hours.toFixed(2)}u × €${hourlyRate.toFixed(2)}/u + ${machine.qty_days.toFixed(2)}d × €${dailyRate.toFixed(2)}/dag`;
                            } else if (machine.qty_hours > 0) {
                              if (machine.machines.unit === 'DAY') {
                                // Convert hours to days for display
                                const daysFromHours = machine.qty_hours / 8;
                                cost = daysFromHours * dailyRate;
                                displayText = `${machine.qty_hours.toFixed(2)}u (${daysFromHours.toFixed(2)}d) × €${dailyRate.toFixed(2)}/dag`;
                              } else {
                                cost = machine.qty_hours * hourlyRate;
                                displayText = `${machine.qty_hours.toFixed(2)}u × €${hourlyRate.toFixed(2)}/u`;
                              }
                            } else if (machine.qty_days > 0) {
                              cost = machine.qty_days * dailyRate;
                              displayText = `${machine.qty_days.toFixed(2)}d × €${dailyRate.toFixed(2)}/dag`;
                            }

                            return (
                              <div key={machine.id} className="flex justify-between items-center">
                                <span className="text-muted-foreground">
                                  {machine.machines.name}: {displayText}
                                </span>
                                <span className="font-medium">€{cost.toFixed(2)}</span>
                              </div>
                            );
                          })}
                          <div className="pt-1 border-t border-blue-300 flex justify-between font-semibold">
                            <span>Totaal machines:</span>
                            <span>€{calculateMachineCost(entry.machine_usage).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    )}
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
                  onClick={() => {
                    console.log('🔴 🔴 🔴 [TimesheetApproval] APPROVE BUTTON CLICKED! 🔴 🔴 🔴');
                    console.log('🔴 [TimesheetApproval] Timesheet:', timesheet);
                    console.log('🔴 [TimesheetApproval] Timesheet ID:', timesheet?.id);
                    console.log('🔴 [TimesheetApproval] Timesheet status:', timesheet?.status);
                    approveAndCreateWorkOrder().catch(err => {
                      console.error('🔴 [TimesheetApproval] Unhandled error:', err);
                    });
                  }}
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
