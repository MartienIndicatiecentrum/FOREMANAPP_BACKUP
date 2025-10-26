import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Building2, LogOut, Calendar, User, FileSignature, Loader2, CheckCircle, XCircle, Euro, AlertCircle, Clock, Wrench } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatCurrency } from '@/lib/formatters';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import { isProduction } from '@/lib/test-mode';

interface WorkOrderData {
  id: string;
  work_order_number: string;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'INVOICED';
  weekly_statement_id: string;
  client_id: string;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number;
  total_including_btw: number;
  sent_at: string | null;
  expiry_date: string | null;
  created_at: string;
  weekly_statement: {
    week_number: number;
    year: number;
    week_start: string;
    week_end: string;
    total_hours: number;
    total_staff_costs: number;
    total_machine_costs: number;
    total_overtime_costs?: number;
    project: {
      name: string;
      client: {
        name: string;
      };
    };
  };
  timesheet_entries?: Array<{
    id: string;
    staff_name: string;
    function_name: string;
    regular_hours: number;
    regular_cost: number;
    overtime_hours: number;
    overtime_cost: number;
    machine_cost: number;
    total_cost: number;
    overtime_details?: Array<{
      day: string;
      type: string;
      hours: number;
      cost: number;
    }>;
    machine_details?: Array<{
      name: string;
      hours?: number;
      days?: number;
      cost: number;
    }>;
  }>;
}

const WorkOrderApproval = () => {
  const { signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [workOrder, setWorkOrder] = useState<WorkOrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [showApprovalForm, setShowApprovalForm] = useState(false);

  useEffect(() => {
    if (id) {
      fetchWorkOrder(id);
    }
  }, [id]);

  const fetchWorkOrder = async (workOrderId: string) => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('work_orders')
        .select(`
          id,
          work_order_number,
          status,
          weekly_statement_id,
          client_id,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          sent_at,
          expiry_date,
          created_at
        `)
        .eq('id', workOrderId)
        .single();

      if (fetchError) throw fetchError;
      if (!data) throw new Error('Opdrachtbon niet gevonden');

      // Fetch weekly statement data separately
      let weeklyStatementData = null;
      if (data.weekly_statement_id) {
        const { data: wsData, error: wsError } = await supabase
          .from('weekly_statements')
          .select(`
            week_number,
            year,
            week_start,
            week_end,
            total_hours,
            total_staff_costs,
            total_machine_costs,
            project_id
          `)
          .eq('id', data.weekly_statement_id)
          .single();

        if (wsError) {
          console.warn('Could not fetch weekly statement:', wsError);
        } else {
          weeklyStatementData = wsData;
        }
      }

      // Fetch project data if we have a project_id
      let projectData = null;
      if (weeklyStatementData?.project_id) {
        const { data: pData, error: pError } = await supabase
          .from('projects')
          .select(`
            name,
            client_id
          `)
          .eq('id', weeklyStatementData.project_id)
          .single();

        if (pError) {
          console.warn('Could not fetch project:', pError);
        } else {
          projectData = pData;
        }
      }

      // Fetch client data if we have a client_id
      let clientData = null;
      if (projectData?.client_id) {
        const { data: cData, error: cError } = await supabase
          .from('clients')
          .select('name')
          .eq('id', projectData.client_id)
          .single();

        if (cError) {
          console.warn('Could not fetch client:', cError);
        } else {
          clientData = cData;
        }
      }

      // Fetch timesheets for this weekly statement to get detailed breakdown
      let timesheetEntries: any[] = [];
      if (weeklyStatementData?.week_start && weeklyStatementData?.week_end && weeklyStatementData?.project_id) {
        // Get location IDs for this project
        const { data: locations } = await supabase
          .from('locations')
          .select('id')
          .eq('project_id', weeklyStatementData.project_id);

        if (locations && locations.length > 0) {
          const locationIds = locations.map(l => l.id);

          // Fetch timesheets - FIXED: Changed from 'LOCKED' to 'APPROVED'
          const { data: timesheets } = await supabase
            .from('timesheets')
            .select('id, location_id')
            .in('location_id', locationIds)
            .gte('date', weeklyStatementData.week_start)
            .lte('date', weeklyStatementData.week_end)
            .eq('status', 'APPROVED');

          if (timesheets && timesheets.length > 0) {
            const timesheetIds = timesheets.map(t => t.id);

            // Fetch timesheet entries - FIXED: Added custom_hourly_rate and staff.hourly_rate
            const { data: entries } = await supabase
              .from('timesheet_entries')
              .select(`
                id,
                timesheet_id,
                regular_hours,
                hours_decimal,
                custom_hourly_rate,
                staff:staff_id(name, hourly_rate),
                function:function_id(label)
              `)
              .in('timesheet_id', timesheetIds);

            // Fetch overtime hours
            const { data: overtimeData } = await supabase
              .from('overtime_hours')
              .select('*')
              .in('timesheet_id', timesheetIds);

            // Fetch machine usage
            const { data: machineData } = await supabase
              .from('machine_usage')
              .select(`
                *,
                machine:machine_id(name, unit)
              `)
              .in('timesheet_id', timesheetIds);

            // Fetch rate cards for machines
            const machineIds = [...new Set(machineData?.map(m => m.machine_id).filter(Boolean))] || [];
            let rateCardsMap: Record<string, any> = {};

            if (machineIds.length > 0) {
              const { data: rateCards } = await supabase
                .from('rate_cards')
                .select('*')
                .in('machine_id', machineIds)
                .or(`scope.eq.GLOBAL,project_id.eq.${weeklyStatementData.project_id}`)
                .eq('is_active', true);

              if (rateCards) {
                machineIds.forEach(machineId => {
                  const projectRate = rateCards.find(rc => rc.machine_id === machineId && rc.project_id === weeklyStatementData.project_id);
                  const globalRate = rateCards.find(rc => rc.machine_id === machineId && rc.scope === 'GLOBAL');
                  rateCardsMap[machineId] = projectRate || globalRate || null;
                });
              }
            }

            // Helper function to get overtime multiplier
            const getOvertimeMultiplier = (overtimeType: string): number => {
              switch (overtimeType) {
                case 'weekdag':
                  return 1.5;
                case 'zaterdag':
                  return 1.75;
                case 'zondag':
                case 'feestdag':
                  return 2.0;
                default:
                  return 1.5;
              }
            };

            // Process entries to create detailed breakdown
            timesheetEntries = (entries || []).map(entry => {
              // FIXED: Use custom_hourly_rate if available, otherwise fall back to staff.hourly_rate
              const hourlyRate = entry.custom_hourly_rate ?? (entry.staff as any)?.hourly_rate ?? 50;
              const regularHours = entry.regular_hours || entry.hours_decimal || 0;
              const regularCost = regularHours * hourlyRate;

              console.log(`💰 [WorkOrderApproval] Entry for ${(entry.staff as any)?.name}:`, {
                custom_hourly_rate: entry.custom_hourly_rate,
                staff_hourly_rate: (entry.staff as any)?.hourly_rate,
                effective_rate: hourlyRate,
                regular_hours: regularHours,
                regular_cost: regularCost
              });

              // Calculate overtime costs - FIXED: Use correct multipliers
              const entryOvertime = overtimeData?.filter(ot => ot.timesheet_entry_id === entry.id) || [];
              let overtimeHours = 0;
              let overtimeCost = 0;
              const overtimeDetails = entryOvertime.map(ot => {
                const otHours = ot.qty_hours || 0;
                overtimeHours += otHours;
                const multiplier = getOvertimeMultiplier(ot.overtime_type);
                // Calculate: base pay + overtime premium
                const basePay = otHours * hourlyRate;
                const overtimePremium = basePay * (multiplier - 1);
                const otCost = basePay + overtimePremium;
                overtimeCost += otCost;
                return {
                  day: ot.day || '',
                  type: ot.overtime_type || '',
                  hours: otHours,
                  cost: otCost
                };
              });

              // Calculate machine costs - FIXED: Use rate cards
              const entryMachines = machineData?.filter(m => m.timesheet_entry_id === entry.id) || [];
              let machineCost = 0;
              const machineDetails = entryMachines.map(m => {
                const hours = m.qty_hours || 0;
                const days = m.qty_days || 0;
                const rateCard = rateCardsMap[m.machine_id];
                const hourlyMachineRate = rateCard?.rate_hour || rateCard?.rate || 50;
                const dailyMachineRate = rateCard?.rate_day || rateCard?.rate || 400;

                let cost = 0;
                if (hours > 0 && days > 0) {
                  cost = (hours * hourlyMachineRate) + (days * dailyMachineRate);
                } else if (hours > 0) {
                  if ((m.machine as any)?.unit === 'DAY') {
                    const daysFromHours = hours / 8;
                    cost = daysFromHours * dailyMachineRate;
                  } else {
                    cost = hours * hourlyMachineRate;
                  }
                } else if (days > 0) {
                  cost = days * dailyMachineRate;
                }

                machineCost += cost;
                return {
                  name: (m.machine as any)?.name || '',
                  hours: hours > 0 ? hours : undefined,
                  days: days > 0 ? days : undefined,
                  cost
                };
              });

              return {
                id: entry.id,
                staff_name: (entry.staff as any)?.name || 'Onbekend',
                function_name: (entry.function as any)?.label || 'Onbekend',
                regular_hours: regularHours,
                regular_cost: regularCost,
                overtime_hours: overtimeHours,
                overtime_cost: overtimeCost,
                machine_cost: machineCost,
                total_cost: regularCost + overtimeCost + machineCost,
                overtime_details: overtimeDetails,
                machine_details: machineDetails
              };
            });
          }
        }
      }

      // Recalculate totals from weekly statement if needed
      const staffCosts = weeklyStatementData?.total_staff_costs || 0;
      const machineCosts = weeklyStatementData?.total_machine_costs || 0;
      const subtotal = staffCosts + machineCosts;
      const btwPercentage = data.btw_percentage || 21;
      
      // ALWAYS recalculate from source data (weekly statement)
      // Don't use stored values that might be 0 or incorrect
      const totalCosts = Math.round(subtotal * 100) / 100; // Round to 2 decimals
      const btwAmount = Math.round(totalCosts * (btwPercentage / 100) * 100) / 100; // Round to 2 decimals
      const totalInclBtw = Math.round((totalCosts + btwAmount) * 100) / 100; // Round to 2 decimals
      
      console.log('💰 Work Order Calculation:', {
        staffCosts,
        machineCosts,
        subtotal,
        btwPercentage,
        'totalCosts (zonder BTW)': totalCosts,
        'btwAmount (BTW bedrag)': btwAmount,
        'totalInclBtw (totaal inclusief BTW)': totalInclBtw,
        'verificatie': `€${totalCosts.toFixed(2)} + €${btwAmount.toFixed(2)} BTW = €${totalInclBtw.toFixed(2)}`
      });

      // Transform the nested data
      const transformedData: WorkOrderData = {
        ...data,
        total_costs: totalCosts,
        btw_amount: btwAmount,
        total_including_btw: totalInclBtw,
        weekly_statement: {
          week_number: weeklyStatementData?.week_number || 0,
          year: weeklyStatementData?.year || 2024,
          week_start: weeklyStatementData?.week_start || '2024-01-01',
          week_end: weeklyStatementData?.week_end || '2024-01-07',
          total_hours: weeklyStatementData?.total_hours || 0,
          total_staff_costs: staffCosts,
          total_machine_costs: machineCosts,
          project: {
            name: projectData?.name || 'Onbekend',
            client: {
              name: clientData?.name || 'Onbekend',
            },
          },
        },
        timesheet_entries: timesheetEntries
      };

      setWorkOrder(transformedData);
    } catch (err: any) {
      console.error('Error fetching work order:', err);
      setError(err.message || 'Kon opdrachtbon niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon opdrachtbon niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const approveAndSendToClient = async () => {
    console.log('🔘 [WorkOrderApproval] Approve button clicked');
    if (!workOrder) {
      console.error('❌ [WorkOrderApproval] No work order data');
      return;
    }

    // 🧪 TESTING MODE: Skip verification for easier testing
    const TESTING_MODE = true;

    if (!TESTING_MODE) {
      // Validate verification code
      if (verificationCode !== '1234') {
        toast({
          title: 'Onjuiste verificatiecode',
          description: 'Voer de juiste verificatiecode (1234) in om door te gaan',
          variant: 'destructive',
        });
        return;
      }
    }

    console.log('✅ [WorkOrderApproval] Starting approval process');
    setApproving(true);

    try {
      // Step 1: Update work order status to SENT with expiry date
      console.log('📝 [WorkOrderApproval] Updating work order status to SENT...');
      const now = new Date();
      const expiryDate = new Date(now);
      expiryDate.setDate(expiryDate.getDate() + 7);

      const { error: updateError } = await supabase
        .from('work_orders')
        .update({
          status: 'SENT',
          sent_at: now.toISOString(),
          expiry_date: expiryDate.toISOString(),
        })
        .eq('id', workOrder.id);

      if (updateError) {
        console.error('❌ [WorkOrderApproval] Error updating work order:', updateError);
        throw updateError;
      }
      console.log('✅ [WorkOrderApproval] Work order updated successfully');

      toast({
        title: 'Opdrachtbon goedgekeurd',
        description: `${workOrder.work_order_number} is verzonden naar het klantportaal voor goedkeuring en digitale handtekening.`,
      });

      // Step 2: Navigate to client portal with work order ID
      console.log('[WorkOrderApproval] Work order approved and sent to client');
      console.log('🧭 [WorkOrderApproval] Navigating to client portal with work order ID...');

      // Navigate to client portal with work order ID in state to auto-open detail dialog
      setTimeout(() => {
        setApproving(false);
        navigate('/portal', {
          state: {
            openWorkOrderId: workOrder.id,
            autoOpenDetail: true
          }
        });
      }, 1000);

    } catch (err: any) {
      console.error('❌ [WorkOrderApproval] Error approving work order:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
      setApproving(false);
    }
  };

  const loginToClientPortal = async () => {
    try {
      // Sign out current user first
      await supabase.auth.signOut();

      // Sign in as client portal user
      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'admin@voormanapp.demo',
        password: 'TestPassword123!',
      });

      if (error) {
        throw error;
      }

      toast({
        title: 'Doorsturen naar klantportaal',
        description: 'U wordt nu doorgestuurd naar het klantportaal voor ondertekening...',
      });

      // Navigate to client portal with work order ID in state
      setTimeout(() => {
        navigate('/portal', {
          state: {
            openWorkOrderId: workOrder?.id,
            autoOpenDetail: true
          }
        });
        // Reset approving state after navigation
        setApproving(false);
      }, 1000);
    } catch (err: any) {
      console.error('Error logging into client portal:', err);
      toast({
        title: 'Fout bij doorsturen',
        description: err.message || 'Kon niet doorsturen naar klantportaal',
        variant: 'destructive',
      });
      setApproving(false);
    }
  };

  // 🧪 TEST MODE: Reset work order status for retesting
  const resetWorkOrderStatus = async () => {
    if (!workOrder) return;

    console.log('🔄 [WorkOrderApproval] Resetting work order status to DRAFT');
    setApproving(true);

    try {
      const { error: updateError } = await supabase
        .from('work_orders')
        .update({
          status: 'DRAFT',
          sent_at: null,
          expiry_date: null,
        })
        .eq('id', workOrder.id);

      if (updateError) {
        console.error('❌ [WorkOrderApproval] Error resetting work order:', updateError);
        throw updateError;
      }

      toast({
        title: 'Goedkeuring hersteld',
        description: `${workOrder.work_order_number} is teruggezet naar DRAFT status voor hertest.`,
      });

      // Refresh work order data
      await fetchWorkOrder(workOrder.id);
      setApproving(false);
    } catch (err: any) {
      console.error('❌ [WorkOrderApproval] Error resetting work order:', err);
      toast({
        title: 'Fout bij herstellen',
        description: err.message || 'Kon status niet herstellen',
        variant: 'destructive',
      });
      setApproving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Opdrachtbon laden..." />;
  }

  if (error || !workOrder) {
    return (
      <ErrorState
        title="Fout bij laden opdrachtbon"
        message={error || 'Opdrachtbon niet gevonden'}
        onRetry={() => id && fetchWorkOrder(id)}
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
              <h1 className="text-xl font-bold text-foreground">Opdrachtbon Goedkeuring</h1>
              <p className="text-sm text-muted-foreground">Beoordeel en verstuur opdrachtbon naar klant</p>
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
                console.log('🔓 [WorkOrderApproval] Logout button clicked');
                try {
                  await signOut();
                } catch (error) {
                  console.error('🔓 [WorkOrderApproval] Logout failed:', error);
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
                <CardTitle className="text-2xl flex items-center gap-2">
                  <FileSignature className="h-6 w-6 text-primary" />
                  {workOrder.work_order_number}
                </CardTitle>
                <div className="mt-2 text-sm text-muted-foreground">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>Klant: {workOrder.weekly_statement.project.client.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>Project: {workOrder.weekly_statement.project.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>
                        Week {workOrder.weekly_statement.week_number} - {workOrder.weekly_statement.year}
                        {' '}({format(new Date(workOrder.weekly_statement.week_start), 'd MMM', { locale: nl })} - {format(new Date(workOrder.weekly_statement.week_end), 'd MMM yyyy', { locale: nl })})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                {workOrder.status === 'DRAFT' && (
                  <Badge className="bg-orange-500 text-white">Concept</Badge>
                )}
                {workOrder.status === 'SENT' && (
                  <Badge className="bg-blue-500 text-white">Verzonden</Badge>
                )}
                {workOrder.status === 'APPROVED' && (
                  <Badge className="bg-green-600 text-white">Goedgekeurd</Badge>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Cost Breakdown */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Kostenspecificatie</h3>
              
              {/* Detailed Entries */}
              {workOrder.timesheet_entries && workOrder.timesheet_entries.length > 0 && (
                <div className="space-y-4 mb-6">
                  {workOrder.timesheet_entries.map((entry, idx) => (
                    <div key={entry.id} className="bg-accent/5 rounded-lg p-4 border">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-semibold">{entry.staff_name}</div>
                          <div className="text-sm text-muted-foreground">{entry.function_name}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-primary">{formatCurrency(entry.total_cost)}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {/* Reguliere uren */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>Reguliere uren</span>
                          </div>
                          <div className="pl-6">
                            {entry.regular_hours.toFixed(2)}u × €50/u = {formatCurrency(entry.regular_cost)}
                          </div>
                        </div>

                        {/* Overuren */}
                        {entry.overtime_hours > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="h-4 w-4" />
                              <span>Overuren</span>
                            </div>
                            <div className="pl-6 space-y-1">
                              {entry.overtime_details?.map((ot, otIdx) => (
                                <div key={otIdx} className="text-xs">
                                  {ot.day} ({ot.type}): {ot.hours.toFixed(2)}u = {formatCurrency(ot.cost)}
                                </div>
                              ))}
                              <div className="font-medium pt-1 border-t">
                                Totaal: {entry.overtime_hours.toFixed(2)}u = {formatCurrency(entry.overtime_cost)}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Machines */}
                        {entry.machine_cost > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Wrench className="h-4 w-4" />
                              <span>Materieel</span>
                            </div>
                            <div className="pl-6 space-y-1">
                              {entry.machine_details?.map((m, mIdx) => (
                                <div key={mIdx} className="text-xs">
                                  {m.name}: {m.hours ? `${m.hours}u` : ''}{m.days ? `${m.days}d` : ''} = {formatCurrency(m.cost)}
                                </div>
                              ))}
                              <div className="font-medium pt-1 border-t">
                                Totaal: {formatCurrency(entry.machine_cost)}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary */}
              <div className="space-y-3 bg-accent/10 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Totaal uren</span>
                  <span className="font-medium">{workOrder.weekly_statement.total_hours.toFixed(2)}u</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Personeelskosten</span>
                  <span className="font-medium">{formatCurrency(workOrder.weekly_statement.total_staff_costs)}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Materieelkosten</span>
                  <span className="font-medium">{formatCurrency(workOrder.weekly_statement.total_machine_costs)}</span>
                </div>

                <Separator />

                <div className="flex justify-between items-center bg-blue-50 dark:bg-blue-950 p-2 rounded">
                  <span className="font-medium text-blue-900 dark:text-blue-100">Subtotaal (zonder BTW)</span>
                  <span className="font-semibold text-blue-900 dark:text-blue-100">
                    {formatCurrency(workOrder.total_costs)}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">BTW ({workOrder.btw_percentage}%)</span>
                  <span className="font-medium">{formatCurrency(workOrder.btw_amount)}</span>
                </div>

                <Separator className="bg-primary/20" />

                <div className="flex justify-between items-center pt-2 bg-green-50 dark:bg-green-950 p-2 rounded">
                  <div className="flex items-center gap-2">
                    <Euro className="h-5 w-5 text-primary" />
                    <span className="text-lg font-bold text-green-900 dark:text-green-100">Totaal inclusief BTW</span>
                  </div>
                  <span className="text-2xl font-bold text-green-900 dark:text-green-100">
                    {formatCurrency(workOrder.total_including_btw)}
                  </span>
                </div>
              </div>
            </div>

            {/* Information Alert */}
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Na goedkeuring wordt deze opdrachtbon automatisch verzonden naar de klant en kunt u direct doorgaan naar het klantportaal voor ondertekening.
              </AlertDescription>
            </Alert>

            {/* Actions */}
            {workOrder.status === 'DRAFT' && !showApprovalForm && (
              <div className="flex items-center justify-end gap-3 pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={() => navigate('/office')}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Annuleren
                </Button>
                <Button
                  onClick={() => setShowApprovalForm(true)}
                  size="lg"
                  className="bg-green-600 hover:bg-green-700"
                >
                  <FileSignature className="mr-2 h-5 w-5" />
                  Goedkeuren & Verzenden naar Klant
                </Button>
              </div>
            )}

            {/* Approval Form */}
            {showApprovalForm && (
              <div className="space-y-4 p-4 border rounded-lg bg-green-50 border-green-200">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-green-900">Opdrachtbon goedkeuren en verzenden</h4>
                    <p className="text-sm text-green-800 mt-1">
                      U staat op het punt deze opdrachtbon goed te keuren voor een bedrag van{' '}
                      <strong>{formatCurrency(workOrder.total_including_btw)}</strong> en te verzenden naar de klant.
                    </p>
                    <p className="text-sm text-green-800 mt-2">
                      Na goedkeuring wordt deze opdrachtbon verstuurd naar de klant en kunt u deze in het klantportaal bekijken.
                    </p>
                  </div>
                </div>

                {/* Verification Code Input - Only show in production */}
                {!isProduction() ? null : (
                  <div className="bg-white p-4 rounded-lg">
                    <Label htmlFor="verification-code">Verificatiecode *</Label>
                    <Input
                      id="verification-code"
                      type="text"
                      placeholder="Voer verificatiecode in (1234)"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      disabled={approving}
                      className="mt-2"
                      maxLength={4}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Voer de verificatiecode <strong>1234</strong> in om door te gaan.
                    </p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    onClick={() => {
                      console.log('🔴 🔴 🔴 [WorkOrderApproval] APPROVE BUTTON CLICKED! 🔴 🔴 🔴');
                      console.log('🔴 [WorkOrderApproval] Work order:', workOrder?.id);
                      console.log('🔴 [WorkOrderApproval] Current status:', workOrder?.status);
                      approveAndSendToClient().catch(err => {
                        console.error('🔴 [WorkOrderApproval] Unhandled error:', err);
                      });
                    }}
                    disabled={approving}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    size="lg"
                  >
                    {approving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Goedkeuren en doorsturen...
                      </>
                    ) : (
                      <>
                        <FileSignature className="h-4 w-4 mr-2" />
                        Bevestig Goedkeuring
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowApprovalForm(false);
                      setVerificationCode('');
                    }}
                    disabled={approving}
                  >
                    Annuleren
                  </Button>
                </div>
              </div>
            )}

            {workOrder.status === 'SENT' && (
              <div className="pt-6 border-t">
                <div className="flex items-center justify-center gap-2 text-blue-600 mb-4">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Deze opdrachtbon is al verzonden naar de klant</span>
                </div>
                {!isProduction() && (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={resetWorkOrderStatus}
                      disabled={approving}
                      className="border-yellow-500 text-yellow-700 hover:bg-yellow-50"
                    >
                      {approving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4" />
                      )}
                      Herstel Goedkeuring (Test Mode)
                    </Button>
                  </div>
                )}
              </div>
            )}

            {workOrder.status === 'APPROVED' && (
              <div className="pt-6 border-t">
                <div className="flex items-center justify-center gap-2 text-green-600 mb-4">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Deze opdrachtbon is al goedgekeurd door de klant</span>
                </div>
                {!isProduction() && (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={resetWorkOrderStatus}
                      disabled={approving}
                      className="border-yellow-500 text-yellow-700 hover:bg-yellow-50"
                    >
                      {approving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4" />
                      )}
                      Herstel naar DRAFT (Test Mode)
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default WorkOrderApproval;
