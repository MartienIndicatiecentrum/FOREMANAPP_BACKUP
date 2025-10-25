import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Euro, RefreshCw, Building2, Eye, CheckCircle, FileSignature, Loader2, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { supabase } from '@/integrations/supabase/client';
import WeeklyStatementDetail from './WeeklyStatementDetail';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';

interface WeeklyStatement {
  id: string;
  week_number: number;
  year: number;
  week_start: string;
  week_end: string;
  status: 'DRAFT' | 'APPROVED' | 'SENT' | 'PAID';
  total_hours: number;
  total_staff_costs: number;
  total_machine_costs: number;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number;
  total_including_btw: number;
  project: {
    name: string;
    client: {
      name: string;
    };
  };
  created_at: string;
}

const WeeklyStatementList = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [statements, setStatements] = useState<WeeklyStatement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'DRAFT' | 'APPROVED' | 'ALL'>('ALL');
  const [generatingWorkOrder, setGeneratingWorkOrder] = useState<string | null>(null);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [selectedStatementForEmail, setSelectedStatementForEmail] = useState<WeeklyStatement | null>(null);
  const [customerEmail, setCustomerEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    fetchStatements();
  }, [statusFilter]);

  const fetchStatements = async () => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from('weekly_statements')
        .select(`
          id,
          week_number,
          year,
          week_start,
          week_end,
          status,
          total_hours,
          total_staff_costs,
          total_machine_costs,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          created_at,
          project:projects(
            name,
            client:clients(name)
          )
        `);

      // Apply status filter based on selected tab
      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      }
      // For 'ALL', show all statuses without filtering

      const { data, error: queryError } = await query
        .order('year', { ascending: false })
        .order('week_number', { ascending: false })
        .limit(50);

      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      setStatements(data || []);
    } catch (err: any) {
      console.error('Error fetching statements:', err);
      setError(err.message || 'Kon afrekenstaten niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon afrekenstaten niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEmailDialog = (statement: WeeklyStatement) => {
    setSelectedStatementForEmail(statement);
    setCustomerEmail('');
    setEmailDialogOpen(true);
  };

  const handleSendEmail = async () => {
    if (!selectedStatementForEmail) return;

    if (!customerEmail.trim()) {
      toast({
        title: 'Email vereist',
        description: 'Voer een geldig email adres in',
        variant: 'destructive',
      });
      return;
    }

    setSendingEmail(true);
    try {
      // Prepare invoice data for email
      const invoiceData = {
        week_number: selectedStatementForEmail.week_number,
        year: selectedStatementForEmail.year,
        week_start: format(new Date(selectedStatementForEmail.week_start), 'd MMMM yyyy', { locale: nl }),
        week_end: format(new Date(selectedStatementForEmail.week_end), 'd MMMM yyyy', { locale: nl }),
        client_name: selectedStatementForEmail.project.client.name,
        project_name: selectedStatementForEmail.project.name,
        total_hours: selectedStatementForEmail.total_hours,
        total_staff_costs: selectedStatementForEmail.total_staff_costs,
        total_machine_costs: selectedStatementForEmail.total_machine_costs,
        total_costs: selectedStatementForEmail.total_costs,
        btw_percentage: selectedStatementForEmail.btw_percentage,
        btw_amount: selectedStatementForEmail.btw_amount,
        total_including_btw: selectedStatementForEmail.total_including_btw,
        invoice_date: format(new Date(), 'd MMMM yyyy', { locale: nl }),
      };

      // Call Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('send-invoice-email', {
        body: {
          to: customerEmail.trim(),
          invoiceData,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'Email verzonden',
        description: `Factuur Week ${selectedStatementForEmail.week_number}-${selectedStatementForEmail.year} is verzonden naar ${customerEmail}`,
      });

      setEmailDialogOpen(false);
      setCustomerEmail('');
      setSelectedStatementForEmail(null);
    } catch (err: any) {
      console.error('Error sending email:', err);
      toast({
        title: 'Fout bij verzenden',
        description: err.message || 'Kon email niet verzenden',
        variant: 'destructive',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const generateWorkOrder = async (statementId: string) => {
    setGeneratingWorkOrder(statementId);

    // Create query timeout to prevent hanging
    let timedOut = false;
    const queryTimeout = setTimeout(() => {
      console.warn('Work order generation timed out after 10 seconds');
      timedOut = true;
      setGeneratingWorkOrder(null);
      toast({
        title: 'Time-out',
        description: 'Het aanmaken van de opdrachtbon duurde te lang. Probeer het opnieuw of neem contact op met support.',
        variant: 'destructive',
      });
    }, 10000); // 10 second timeout

    try {
      console.log('Step 1: Fetching weekly statement with client_id...');
      // Get the weekly statement details with client_id
      const { data: statement, error: fetchError } = await supabase
        .from('weekly_statements')
        .select(`
          id,
          project_id,
          total_cost,
          projects!inner(
            client_id
          )
        `)
        .eq('id', statementId)
        .single();

      if (timedOut) {
        console.warn('Operation completed after timeout - ignoring results');
        return;
      }

      if (fetchError || !statement) {
        throw new Error(fetchError?.message || 'Kon afrekenstaat niet ophalen');
      }
      console.log('Step 1: ✓ Weekly statement fetched successfully');

      // Extract client_id from nested projects object
      const clientId = (statement.projects as any)?.client_id;
      if (!clientId) {
        throw new Error('Geen klant gekoppeld aan dit project');
      }
      console.log('Step 2: ✓ Client ID extracted:', clientId);

      console.log('Step 3: Checking for existing work order...');
      // Check if work order already exists
      const { data: existingWorkOrder, error: checkError } = await supabase
        .from('work_orders')
        .select('id, work_order_number')
        .eq('weekly_statement_id', statementId)
        .maybeSingle();

      if (timedOut) {
        console.warn('Operation completed after timeout - ignoring results');
        return;
      }

      if (checkError && checkError.code !== 'PGRST116') {
        throw new Error(checkError.message);
      }

      if (existingWorkOrder) {
        clearTimeout(queryTimeout);
        toast({
          title: 'Opdrachtbon bestaat al',
          description: `Er bestaat al een opdrachtbon (${existingWorkOrder.work_order_number}) voor deze afrekenstaat.`,
          variant: 'destructive',
        });
        return;
      }
      console.log('Step 3: ✓ No existing work order found');

      console.log('Step 4: Generating work order number via RPC...');
      // Generate work order number
      const { data: woNumber, error: numberError } = await supabase
        .rpc('generate_work_order_number');

      if (timedOut) {
        console.warn('Operation completed after timeout - ignoring results');
        return;
      }

      if (numberError || !woNumber) {
        throw new Error(numberError?.message || 'Kon opdrachtbon nummer niet genereren');
      }
      console.log('Step 4: ✓ Work order number generated:', woNumber);

      console.log('Step 5: Calculating costs and BTW...');
      // Calculate BTW amount (21% standard Dutch VAT rate)
      const totalCosts = statement.total_cost || 0;
      const btwPercentage = 0.21; // 21% BTW
      const btwAmount = totalCosts * btwPercentage;
      const totalIncludingBtw = totalCosts + btwAmount;
      console.log('Step 5: ✓ Costs calculated:', { totalCosts, btwAmount, totalIncludingBtw });

      console.log('Step 6: Inserting work order into database...');
      // Create work order with costs from weekly statement
      const workOrderData: any = {
        weekly_statement_id: statementId,
        work_order_number: woNumber,
        status: 'DRAFT',
        project_id: statement.project_id,
        client_id: clientId,
        total_costs: totalCosts,
        btw_amount: btwAmount,
        total_including_btw: totalIncludingBtw,
      };

      const { error: insertError } = await supabase
        .from('work_orders')
        .insert(workOrderData);

      if (timedOut) {
        console.warn('Operation completed after timeout - ignoring results');
        return;
      }

      if (insertError) {
        throw new Error(insertError.message);
      }
      console.log('Step 6: ✓ Work order inserted successfully');

      clearTimeout(queryTimeout);

      toast({
        title: 'Opdrachtbon aangemaakt',
        description: `Opdrachtbon ${woNumber} is succesvol aangemaakt met totaal €${totalIncludingBtw.toFixed(2)} (incl. BTW).`,
      });

      console.log('Step 7: Navigating to work orders tab...');
      // Navigate to office page with workorders tab active
      navigate('/office', { state: { activeTab: 'workorders' } });
      console.log('Step 7: ✓ Navigation initiated');
    } catch (err: any) {
      clearTimeout(queryTimeout);

      if (timedOut) {
        console.warn('Error occurred after timeout - already shown to user');
        return;
      }

      console.error('Error generating work order:', err);
      toast({
        title: 'Fout bij aanmaken opdrachtbon',
        description: err.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    } finally {
      if (!timedOut) {
        setGeneratingWorkOrder(null);
      }
    }
  };

  const formatCurrency = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '€ 0,00';
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const getStatusBadge = (status: WeeklyStatement['status']) => {
    switch (status) {
      case 'DRAFT':
        return <Badge className="bg-orange-500 text-white hover:bg-orange-600">Concept</Badge>;
      case 'APPROVED':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Goedgekeurd</Badge>;
      case 'SENT':
        return <Badge className="bg-blue-500 text-white hover:bg-blue-600">Verzonden</Badge>;
      case 'PAID':
        return <Badge className="bg-primary text-primary-foreground">Betaald</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState message="Afrekenstaten laden..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        title="Fout bij laden afrekenstaten"
        message={error}
        onRetry={fetchStatements}
      />
    );
  }

  // Empty state
  if (statements.length === 0) {
    const emptyStateConfig = {
      DRAFT: {
        title: 'Geen afrekenstaten (concept)',
        description: 'Er zijn momenteel geen afrekenstaten met status "Concept".',
      },
      APPROVED: {
        title: 'Geen goedgekeurde afrekenstaten',
        description: 'Er zijn momenteel geen goedgekeurde afrekenstaten.',
      },
      ALL: {
        title: 'Geen afrekenstaten',
        description: 'Er zijn nog geen afrekenstaten aangemaakt. Maak een nieuwe afrekenstaat aan per project.',
      },
    };

    const config = emptyStateConfig[statusFilter];

    return (
      <EmptyState
        icon={FileText}
        title={config.title}
        description={config.description}
        action={{
          label: 'Vernieuwen',
          onClick: fetchStatements,
        }}
      />
    );
  }

  // Success - show statements
  return (
    <div className="space-y-4">
      {/* Status Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'DRAFT' | 'APPROVED' | 'ALL')}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="DRAFT">Te Verwerken</TabsTrigger>
            <TabsTrigger value="APPROVED">Goedgekeurd</TabsTrigger>
            <TabsTrigger value="ALL">Alle</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" onClick={fetchStatements}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Vernieuwen
          </Button>
        </div>

        <TabsContent value={statusFilter} className="mt-0">
          {/* Header with counts */}
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              {statements.length} afrekenstaat{statements.length !== 1 ? 'en' : ''}
            </p>
          </div>

      {/* Statement cards */}
      {statements.map((statement) => (
        <Card key={statement.id} className="hover:shadow-medium transition-shadow">
          <CardContent className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-semibold">
                    Week {statement.week_number} - {statement.year}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    ({format(new Date(statement.week_start), 'd MMM', { locale: nl })} -{' '}
                    {format(new Date(statement.week_end), 'd MMM yyyy', { locale: nl })})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {statement.project.client.name} - {statement.project.name}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(statement.status)}
              </div>
            </div>

            {/* Content - Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
              {/* Hours */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Totaal uren</p>
                <p className="font-semibold">{statement.total_hours.toFixed(2)}u</p>
              </div>

              {/* Staff Costs */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Personeelskosten</p>
                <p className="font-semibold">{formatCurrency(statement.total_staff_costs)}</p>
              </div>

              {/* Machine Costs */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Materieelkosten</p>
                <p className="font-semibold">{formatCurrency(statement.total_machine_costs)}</p>
              </div>
            </div>

            {/* Totals */}
            <div className="pt-3 border-t space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotaal</span>
                <span className="font-semibold">{formatCurrency(statement.total_costs)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  BTW ({statement.btw_percentage}%)
                </span>
                <span className="font-semibold">{formatCurrency(statement.btw_amount)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center gap-2 font-semibold">
                  <Euro className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Totaal incl. BTW</span>
                </div>
                <div className="text-lg font-bold text-primary">
                  {formatCurrency(statement.total_including_btw)}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t flex items-center justify-end gap-2">
              {statement.status === 'APPROVED' && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEmailDialog(statement)}
                  >
                    <Mail className="h-4 w-4 mr-1" aria-hidden="true" />
                    Email
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => generateWorkOrder(statement.id)}
                    disabled={generatingWorkOrder === statement.id}
                  >
                    {generatingWorkOrder === statement.id ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden="true" />
                        Aanmaken...
                      </>
                    ) : (
                      <>
                        <FileSignature className="h-4 w-4 mr-1" aria-hidden="true" />
                        Genereer Opdrachtbon
                      </>
                    )}
                  </Button>
                </>
              )}
              <Button
                variant={statement.status === 'DRAFT' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setSelectedStatementId(statement.id);
                  setDetailDialogOpen(true);
                }}
              >
                {statement.status === 'DRAFT' ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-1" aria-hidden="true" />
                    Goedkeuren
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                    Details
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

        </TabsContent>
      </Tabs>

      {/* Detail Dialog */}
      {selectedStatementId && (
        <WeeklyStatementDetail
          statementId={selectedStatementId}
          open={detailDialogOpen}
          onOpenChange={setDetailDialogOpen}
          onApproved={() => {
            // Refresh the list after approval
            fetchStatements();
          }}
        />
      )}

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Factuur Emailen
            </DialogTitle>
            <DialogDescription>
              Verstuur de factuur naar de klant per email
            </DialogDescription>
          </DialogHeader>

          {selectedStatementForEmail && (
            <div className="space-y-4 py-4">
              {/* Statement Info */}
              <div className="bg-muted/30 p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Week:</span>
                  <span className="font-medium">
                    Week {selectedStatementForEmail.week_number} - {selectedStatementForEmail.year}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Klant:</span>
                  <span className="font-medium">{selectedStatementForEmail.project.client.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Project:</span>
                  <span className="font-medium">{selectedStatementForEmail.project.name}</span>
                </div>
                <div className="flex justify-between font-bold pt-2 border-t">
                  <span>Totaal incl. BTW:</span>
                  <span className="text-primary">{formatCurrency(selectedStatementForEmail.total_including_btw)}</span>
                </div>
              </div>

              {/* Email Input */}
              <div className="space-y-2">
                <Label htmlFor="customer-email">Email Adres Klant</Label>
                <Input
                  id="customer-email"
                  type="email"
                  placeholder="klant@voorbeeld.nl"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  disabled={sendingEmail}
                />
                <p className="text-xs text-muted-foreground">
                  De factuur wordt met een professionele email template verstuurd
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEmailDialogOpen(false)}
              disabled={sendingEmail}
            >
              Annuleren
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={sendingEmail || !customerEmail.trim()}
            >
              {sendingEmail ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verzenden...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Versturen
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WeeklyStatementList;
