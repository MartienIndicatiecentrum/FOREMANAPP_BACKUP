import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Building2, LogOut, Calendar, User, ArrowLeft, FileSignature, Loader2, CheckCircle, XCircle, Euro, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatCurrency } from '@/lib/formatters';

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
    project: {
      name: string;
      client: {
        name: string;
      };
    };
  };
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
        totalCosts,
        btwAmount,
        totalInclBtw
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
    if (!workOrder) return;

    // 🧪 TESTING MODE: Skip verification and auto-login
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

    setApproving(true);

    try {
      // Step 1: Update work order status to SENT with expiry date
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

      if (updateError) throw updateError;

      toast({
        title: 'Opdrachtbon goedgekeurd',
        description: `${workOrder.work_order_number} is verzonden naar de klant en vervalt over 7 dagen.`,
      });

      // Step 2: Auto-login to client portal (SKIP IN TESTING MODE)
      if (!TESTING_MODE) {
        await loginToClientPortal();
      } else {
        // In testing mode, just navigate directly without login
        console.log('[TESTING MODE] Skipping auto-login, navigating to portal directly');
        setTimeout(() => {
          navigate('/portal', {
            state: {
              openWorkOrderId: workOrder.id,
              autoOpenDetail: true
            }
          });
        }, 1000);
        setApproving(false);
      }

    } catch (err: any) {
      console.error('Error approving work order:', err);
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
        email: 'klantportaal@test.nl',
        password: 'klantportaal',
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
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/office')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Terug naar Kantoor
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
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

                <div className="flex justify-between items-center">
                  <span className="font-medium">Subtotaal</span>
                  <span className="font-semibold">
                    {formatCurrency(workOrder.total_costs)}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">BTW ({workOrder.btw_percentage}%)</span>
                  <span className="font-medium">{formatCurrency(workOrder.btw_amount)}</span>
                </div>

                <Separator className="bg-primary/20" />

                <div className="flex justify-between items-center pt-2">
                  <div className="flex items-center gap-2">
                    <Euro className="h-5 w-5 text-primary" />
                    <span className="text-lg font-bold">Totaal incl. BTW</span>
                  </div>
                  <span className="text-2xl font-bold text-primary">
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
                      Na goedkeuring wordt u automatisch doorgestuurd naar het klantportaal om de opdrachtbon digitaal te ondertekenen.
                    </p>
                  </div>
                </div>

                {/* Verification Code Input */}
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

                <div className="flex gap-2">
                  <Button
                    onClick={approveAndSendToClient}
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
              <div className="flex items-center justify-center gap-2 pt-6 border-t text-blue-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Deze opdrachtbon is al verzonden naar de klant</span>
              </div>
            )}

            {workOrder.status === 'APPROVED' && (
              <div className="flex items-center justify-center gap-2 pt-6 border-t text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Deze opdrachtbon is al goedgekeurd door de klant</span>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default WorkOrderApproval;
