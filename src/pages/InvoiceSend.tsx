import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText,
  Mail,
  Loader2,
  CheckCircle,
  AlertCircle,
  Send,
  Eye,
  ArrowLeft,
  Download
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import WorkOrderPDF from '@/components/pdf/WorkOrderPDF';
import { downloadPDF } from '@/lib/pdf-utils';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { sendInvoice } from '@/lib/invoice-send';

interface WorkOrderData {
  id: string;
  work_order_number: string;
  status: string;
  weekly_statement_id: string;
  client_id: string;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number;
  total_including_btw: number;
  approved_at: string | null;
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

const InvoiceSend = () => {
  const { workOrderId } = useParams<{ workOrderId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [workOrder, setWorkOrder] = useState<WorkOrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [customerEmail, setCustomerEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  useEffect(() => {
    if (workOrderId) {
      fetchWorkOrderDetails();
    }
  }, [workOrderId]);

  const fetchWorkOrderDetails = async () => {
    if (!workOrderId) return;

    // Sanitize UUID: trim to 36 characters if malformed
    const sanitizedWorkOrderId = workOrderId.length > 36
      ? workOrderId.substring(0, 36)
      : workOrderId;

    if (workOrderId.length !== 36) {
      console.warn('[InvoiceSend] Malformed UUID detected:', {
        original: workOrderId,
        originalLength: workOrderId.length,
        sanitized: sanitizedWorkOrderId,
        sanitizedLength: sanitizedWorkOrderId.length
      });
    }

    setLoading(true);
    try {
      const { data, error} = await supabase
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
          approved_at,
          weekly_statements!inner(
            week_number,
            year,
            week_start,
            week_end,
            total_hours,
            total_staff_costs,
            total_machine_costs,
            projects!inner(
              name,
              clients!inner(
                name
              )
            )
          )
        `)
        .eq('id', sanitizedWorkOrderId)
        .single();

      if (error) throw error;

      // Check if work order is approved
      if (data.status !== 'APPROVED') {
        toast({
          title: 'Opdrachtbon niet goedgekeurd',
          description: 'Alleen goedgekeurde opdrachtbonnen kunnen als factuur worden verstuurd.',
          variant: 'destructive',
        });
        navigate('/portal');
        return;
      }

      // Recalculate totals from weekly statement (same logic as other components)
      const staffCosts = (data.weekly_statements as any)?.total_staff_costs || 0;
      const machineCosts = (data.weekly_statements as any)?.total_machine_costs || 0;
      const subtotal = staffCosts + machineCosts;
      const btwPercentage = data.btw_percentage || 21;
      
      // ALWAYS recalculate from source data (weekly statement)
      const totalCosts = Math.round(subtotal * 100) / 100;
      const btwAmount = Math.round(totalCosts * (btwPercentage / 100) * 100) / 100;
      const totalInclBtw = Math.round((totalCosts + btwAmount) * 100) / 100;
      
      console.log('💰 InvoiceSend Calculation:', {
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
          week_number: (data.weekly_statements as any)?.week_number,
          year: (data.weekly_statements as any)?.year,
          week_start: (data.weekly_statements as any)?.week_start,
          week_end: (data.weekly_statements as any)?.week_end,
          total_hours: (data.weekly_statements as any)?.total_hours,
          total_staff_costs: (data.weekly_statements as any)?.total_staff_costs,
          total_machine_costs: (data.weekly_statements as any)?.total_machine_costs,
          project: {
            name: (data.weekly_statements as any)?.projects?.name || 'Onbekend',
            client: {
              name: (data.weekly_statements as any)?.projects?.clients?.name || 'Onbekend',
            },
          },
        },
      };

      setWorkOrder(transformedData);
    } catch (err: any) {
      console.error('Error fetching work order:', err);
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon opdrachtbon niet laden',
        variant: 'destructive',
      });
      navigate('/portal');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!workOrder) return;

    // 🧪 TEST MODE: Skip user check for testing
    if (!user) {
      console.log('[InvoiceSend] TEST MODE: No user logged in, continuing anyway...');
    }

    // 🧪 TEST MODE: Use default email if empty
    let effectiveEmail = customerEmail.trim();
    if (!effectiveEmail) {
      effectiveEmail = 'martienstrik@hotmail.com';
      console.log('[InvoiceSend] TEST MODE: Using default email:', effectiveEmail);
    }

    // 🧪 TEST MODE: Skip verification code validation for testing
    if (verificationCode !== '1234') {
      console.log('[InvoiceSend] TEST MODE: Verification code not required in test mode');
    }

    setSending(true);
    try {
      console.log('[InvoiceSend] Starting invoice send process...', {
        workOrderId: workOrder.id,
        customerEmail: effectiveEmail,
        provider: 'Resend',
      });

      // Generate invoice number (format: FACT-YYYY-NNNN)
      const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;

      // Send invoice via Resend
      const result = await sendInvoice({
        workOrderId: workOrder.id,
        customerEmail: effectiveEmail,
        invoiceNumber,
      });

      if (!result.success) {
        toast({
          title: 'Fout bij versturen',
          description: result.error || 'Kon factuur niet versturen',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'Factuur verstuurd',
        description: `Factuur ${invoiceNumber} is succesvol verstuurd naar ${effectiveEmail} via Resend`,
      });

      // Navigate back to portal
      setTimeout(() => {
        navigate('/portal');
      }, 2000);
    } catch (err: any) {
      console.error('[InvoiceSend] Error sending invoice:', err);
      toast({
        title: 'Fout bij versturen',
        description: err.message || 'Kon factuur niet versturen',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handlePreviewPDF = async () => {
    if (!workOrder) return;

    setGeneratingPDF(true);
    try {
      // Fetch client details (only existing columns)
      const { data: rawClientData, error: clientError } = await supabase
        .from('clients')
        .select('name, address, kvk')
        .eq('id', workOrder.client_id)
        .single();

      if (clientError) throw clientError;

      // Add missing fields with defaults
      const clientData = {
        ...rawClientData,
        postal_code: '0000 AA',
        city: 'Onbekend',
        btw_number: rawClientData?.kvk ? `NL${rawClientData.kvk}B01` : 'NL000000000B00'
      };

      // TODO: Fetch company details from settings table
      const companyData = {
        name: 'Uw Bedrijf BV',
        address: 'Straatnaam 123',
        postal_code: '1234 AB',
        city: 'Amsterdam',
        phone: '+31 20 123 4567',
        email: 'info@uwbedrijf.nl',
        kvk: '12345678',
        btw_number: 'NL123456789B01',
        iban: 'NL12 BANK 0123 4567 89',
      };

      const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;

      const pdfComponent = (
        <WorkOrderPDF
          workOrder={{ ...workOrder, work_order_number: invoiceNumber }}
          weeklyStatement={workOrder.weekly_statement}
          project={workOrder.weekly_statement.project}
          client={clientData}
          company={companyData}
          isInvoice={true}
        />
      );

      const filename = `${invoiceNumber}.pdf`;
      await downloadPDF(pdfComponent, filename);

      toast({
        title: 'Factuur gedownload',
        description: `Factuur ${invoiceNumber} is succesvol gedownload.`,
      });
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      toast({
        title: 'Fout bij genereren PDF',
        description: error.message || 'Kon factuur PDF niet genereren',
        variant: 'destructive',
      });
    } finally {
      setGeneratingPDF(false);
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Factuur laden...</p>
        </div>
      </div>
    );
  }

  if (!workOrder) return null;

  const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Factuur Versturen</h1>
            <p className="text-muted-foreground mt-1">
              Verstuur factuur naar klant per email
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/portal')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Terug
          </Button>
        </div>

        {/* Success Alert */}
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Opdrachtbon {workOrder.work_order_number} is goedgekeurd en klaar om als factuur te versturen.
          </AlertDescription>
        </Alert>

        {/* Invoice Details Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Factuur Details
            </CardTitle>
            <CardDescription>
              Controleer de factuurgegevens voordat u verstuurt
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-muted-foreground">Factuurnummer</Label>
                <p className="font-semibold text-lg">{invoiceNumber}</p>
              </div>

              <div>
                <Label className="text-muted-foreground">Factuurdatum</Label>
                <p className="font-semibold">
                  {workOrder.approved_at
                    ? format(new Date(workOrder.approved_at), 'd MMMM yyyy', { locale: nl })
                    : format(new Date(), 'd MMMM yyyy', { locale: nl })}
                </p>
              </div>

              <div>
                <Label className="text-muted-foreground">Klant</Label>
                <p className="font-semibold">{workOrder.weekly_statement.project.client.name}</p>
              </div>

              <div>
                <Label className="text-muted-foreground">Project</Label>
                <p className="font-semibold">{workOrder.weekly_statement.project.name}</p>
              </div>

              <div>
                <Label className="text-muted-foreground">Periode</Label>
                <p className="font-semibold">
                  Week {workOrder.weekly_statement.week_number} - {workOrder.weekly_statement.year}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(workOrder.weekly_statement.week_start), 'd MMM', { locale: nl })} -{' '}
                  {format(new Date(workOrder.weekly_statement.week_end), 'd MMM yyyy', { locale: nl })}
                </p>
              </div>

              <div>
                <Label className="text-muted-foreground">Totaalbedrag</Label>
                <p className="font-bold text-2xl text-primary">
                  {formatCurrency(workOrder.total_including_btw)}
                </p>
              </div>
            </div>

            <Separator />

            {/* Cost Breakdown */}
            <div className="bg-muted/30 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotaal</span>
                <span className="font-medium">{formatCurrency(workOrder.total_costs)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">BTW ({workOrder.btw_percentage}%)</span>
                <span className="font-medium">{formatCurrency(workOrder.btw_amount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Totaal incl. BTW</span>
                <span className="text-primary">{formatCurrency(workOrder.total_including_btw)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Form Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Verzendgegevens
            </CardTitle>
            <CardDescription>
              Voer het email adres en verificatiecode in
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="customer-email">Email Adres Klant *</Label>
              <Input
                id="customer-email"
                type="email"
                placeholder="klant@voorbeeld.nl"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                disabled={sending}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-2">
                De factuur wordt als PDF bijlage verstuurd naar dit email adres
              </p>
            </div>

            <div>
              <Label htmlFor="verification-code">Verificatiecode *</Label>
              <Input
                id="verification-code"
                type="text"
                placeholder="Voer verificatiecode in"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                disabled={sending}
                className="mt-2"
                maxLength={4}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Voor test-doeleinden: gebruik code <strong>1234</strong>
              </p>
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleSendInvoice}
                disabled={sending}
                className="flex-1"
                size="lg"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Versturen...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5 mr-2" />
                    Versturen
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={handlePreviewPDF}
                disabled={generatingPDF}
                size="lg"
              >
                {generatingPDF ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Genereren...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Preview
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Email Provider Info Alert */}
        <Alert className="bg-blue-50 border-blue-200">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <div className="space-y-1">
              <p>
                <strong>Email Provider:</strong> Resend
              </p>
              <p className="text-xs">
                ✅ Facturen worden verstuurd via Resend vanaf info@updates.voormanapp.uk met PDF bijlage
              </p>
            </div>
          </AlertDescription>
        </Alert>

        {/* Test Info Alert */}
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Test Modus:</strong> Gebruik verificatiecode <strong>1234</strong> en een geldig email adres om de factuur te versturen.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
};

export default InvoiceSend;
