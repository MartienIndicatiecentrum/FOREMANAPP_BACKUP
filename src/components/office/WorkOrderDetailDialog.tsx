import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  FileText,
  Calendar,
  Building2,
  Clock,
  Euro,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  FileSignature,
  User,
  Download,
  Send,
} from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import WorkOrderPDF from '@/components/pdf/WorkOrderPDF';
import { downloadPDF } from '@/lib/pdf-utils';

interface WorkOrderDetailDialogProps {
  workOrderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange?: () => void;
}

interface WorkOrderData {
  id: string;
  work_order_number: string;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  weekly_statement_id: string;
  project_id: string;
  client_id: string;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number;
  total_including_btw: number;
  sent_at: string | null;
  expiry_date: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  signature_url: string | null;
  created_at: string;
  weekly_statement: {
    week_number: number;
    year: number;
    week_start: string;
    week_end: string;
    total_hours: number;
    total_staff_costs: number;
    total_machine_costs: number;
    total_overtime_costs: number;
    project: {
      name: string;
    };
  };
  client: {
    name: string;
    email: string;
  };
}

const WorkOrderDetailDialog = ({ workOrderId, open, onOpenChange, onStatusChange }: WorkOrderDetailDialogProps) => {
  const { toast } = useToast();
  const [workOrder, setWorkOrder] = useState<WorkOrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  useEffect(() => {
    if (workOrderId && open) {
      fetchWorkOrderDetails();
    }
  }, [workOrderId, open]);

  const fetchWorkOrderDetails = async () => {
    if (!workOrderId) return;

    setLoading(true);
    try {
      // First get the work order with weekly_statement and project info
      const { data: woData, error: woError } = await supabase
        .from('work_orders')
        .select(`
          id,
          work_order_number,
          status,
          weekly_statement_id,
          project_id,
          client_id,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          sent_at,
          expiry_date,
          approved_at,
          rejected_at,
          rejection_reason,
          signature_url,
          created_at,
          weekly_statements!inner(
            week_number,
            year,
            week_start,
            week_end,
            total_hours,
            total_staff_costs,
            total_machine_costs,
            total_overtime_costs,
            projects!inner(
              name
            )
          )
        `)
        .eq('id', workOrderId)
        .single();

      if (woError) throw woError;

      // Then get client info separately from public.clients
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name, email')
        .eq('id', woData.client_id)
        .single();

      if (clientError) throw clientError;

      const data = { ...woData, clients: clientData };
      const error = null;

      if (error) throw error;

      // Transform the nested data
      const transformedData: WorkOrderData = {
        ...data,
        weekly_statement: {
          week_number: (data.weekly_statements as any)?.week_number,
          year: (data.weekly_statements as any)?.year,
          week_start: (data.weekly_statements as any)?.week_start,
          week_end: (data.weekly_statements as any)?.week_end,
          total_hours: (data.weekly_statements as any)?.total_hours,
          total_staff_costs: (data.weekly_statements as any)?.total_staff_costs,
          total_machine_costs: (data.weekly_statements as any)?.total_machine_costs,
          total_overtime_costs: (data.weekly_statements as any)?.total_overtime_costs,
          project: {
            name: (data.weekly_statements as any)?.projects?.name || 'Onbekend',
          },
        },
        client: {
          name: (data.clients as any)?.name || 'Onbekend',
          email: (data.clients as any)?.email || '',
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
    } finally {
      setLoading(false);
    }
  };

  const handleSendToClient = async () => {
    if (!workOrder) return;

    setSending(true);
    try {
      const { error } = await supabase
        .from('work_orders')
        .update({
          status: 'SENT',
          sent_at: new Date().toISOString(),
          expiry_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
        })
        .eq('id', workOrder.id);

      if (error) throw error;

      toast({
        title: 'Opdrachtbon verzonden',
        description: `${workOrder.work_order_number} is succesvol verzonden naar ${workOrder.client.name}.`,
      });

      onStatusChange?.();
      onOpenChange(false);
    } catch (err: any) {
      console.error('Error sending work order:', err);
      toast({
        title: 'Fout bij verzenden',
        description: err.message || 'Kon opdrachtbon niet verzenden',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!workOrder) return;

    setGeneratingPDF(true);
    try {
      // Fetch full client details
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name, street, house_number, postal_code, city, kvk_number, btw_number')
        .eq('id', workOrder.client_id)
        .single();

      if (clientError) throw clientError;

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

      // Generate PDF component
      const pdfComponent = (
        <WorkOrderPDF
          workOrder={workOrder}
          weeklyStatement={workOrder.weekly_statement}
          project={workOrder.weekly_statement.project}
          client={clientData}
          company={companyData}
        />
      );

      const filename = `${workOrder.work_order_number}.pdf`;
      await downloadPDF(pdfComponent, filename);

      toast({
        title: 'PDF gedownload',
        description: `${workOrder.work_order_number} is succesvol gedownload.`,
      });
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      toast({
        title: 'Fout bij genereren PDF',
        description: error.message || 'Kon PDF niet genereren',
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

  const getStatusBadge = () => {
    if (!workOrder) return null;

    // Check if expired
    if (workOrder.status === 'SENT' && workOrder.expiry_date) {
      const expiryDate = new Date(workOrder.expiry_date);
      if (expiryDate < new Date()) {
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Verlopen</Badge>;
      }
    }

    switch (workOrder.status) {
      case 'DRAFT':
        return <Badge className="bg-orange-500 text-white hover:bg-orange-600">Concept</Badge>;
      case 'SENT':
        return <Badge className="bg-blue-500 text-white hover:bg-blue-600">Verzonden</Badge>;
      case 'APPROVED':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Goedgekeurd</Badge>;
      case 'REJECTED':
        return <Badge className="bg-red-500 text-white hover:bg-red-600">Afgewezen</Badge>;
      case 'EXPIRED':
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Verlopen</Badge>;
      default:
        return <Badge variant="secondary">{workOrder.status}</Badge>;
    }
  };

  const isExpired = workOrder?.expiry_date && new Date(workOrder.expiry_date) < new Date();

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!workOrder) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {workOrder.work_order_number}
          </DialogTitle>
          <DialogDescription>
            Opdrachtbon voor {workOrder.weekly_statement.project.name} - {workOrder.client.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status Badge */}
          <div className="flex items-center gap-2">
            {getStatusBadge()}
            {workOrder.status === 'SENT' && workOrder.expiry_date && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>
                  Verloopt op {format(new Date(workOrder.expiry_date), 'd MMMM yyyy', { locale: nl })}
                </span>
              </div>
            )}
          </div>

          {/* Status Alerts */}
          {isExpired && workOrder.status === 'SENT' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Deze opdrachtbon is verlopen. Status moet handmatig worden bijgewerkt.
              </AlertDescription>
            </Alert>
          )}

          {workOrder.status === 'APPROVED' && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Goedgekeurd op {workOrder.approved_at ? format(new Date(workOrder.approved_at), 'd MMMM yyyy, HH:mm', { locale: nl }) : 'onbekend'}
              </AlertDescription>
            </Alert>
          )}

          {workOrder.status === 'REJECTED' && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                Afgewezen op {workOrder.rejected_at ? format(new Date(workOrder.rejected_at), 'd MMMM yyyy, HH:mm', { locale: nl }) : 'onbekend'}
                {workOrder.rejection_reason && (
                  <>
                    <br />
                    <strong>Reden:</strong> {workOrder.rejection_reason}
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Client and Project Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-muted-foreground">Klant</Label>
              <div className="flex items-center gap-2 mt-1">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{workOrder.client.name}</span>
              </div>
              {workOrder.client.email && (
                <p className="text-sm text-muted-foreground ml-6">{workOrder.client.email}</p>
              )}
            </div>

            <div>
              <Label className="text-muted-foreground">Project</Label>
              <div className="flex items-center gap-2 mt-1">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{workOrder.weekly_statement.project.name}</span>
              </div>
            </div>

            <div>
              <Label className="text-muted-foreground">Periode</Label>
              <div className="flex items-center gap-2 mt-1">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">
                  Week {workOrder.weekly_statement.week_number} - {workOrder.weekly_statement.year}
                </span>
              </div>
              <p className="text-sm text-muted-foreground ml-6">
                {format(new Date(workOrder.weekly_statement.week_start), 'd MMM', { locale: nl })} -{' '}
                {format(new Date(workOrder.weekly_statement.week_end), 'd MMM yyyy', { locale: nl })}
              </p>
            </div>

            {workOrder.sent_at && (
              <div>
                <Label className="text-muted-foreground">Verzonden</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Send className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    {format(new Date(workOrder.sent_at), 'd MMM yyyy, HH:mm', { locale: nl })}
                  </span>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Cost Breakdown */}
          <div>
            <Label className="text-lg font-semibold mb-4 block">Kostenspecificatie</Label>
            <div className="space-y-3 bg-muted/30 p-4 rounded-lg">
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

              {workOrder.weekly_statement.total_overtime_costs > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Overuren</span>
                  <span className="font-medium">{formatCurrency(workOrder.weekly_statement.total_overtime_costs)}</span>
                </div>
              )}

              <Separator />

              <div className="flex justify-between items-center">
                <span className="font-medium">Subtotaal</span>
                <span className="font-semibold">{formatCurrency(workOrder.total_costs)}</span>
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

          {/* Signature Display */}
          {workOrder.status === 'APPROVED' && workOrder.signature_url && (
            <div>
              <Label className="text-lg font-semibold mb-2 block">Digitale Handtekening</Label>
              <div className="border rounded-lg p-4 bg-muted/30">
                <img
                  src={workOrder.signature_url}
                  alt="Digitale handtekening"
                  className="max-w-md mx-auto border-b border-muted-foreground/20 pb-2"
                />
                <div className="flex items-center gap-2 text-muted-foreground mt-3">
                  <FileSignature className="h-4 w-4" />
                  <span className="text-sm">
                    Ondertekend op {workOrder.approved_at ? format(new Date(workOrder.approved_at), 'd MMMM yyyy, HH:mm', { locale: nl }) : 'onbekend'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            {workOrder.status === 'DRAFT' && (
              <Button
                onClick={handleSendToClient}
                disabled={sending}
                className="flex-1"
                size="lg"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Verzenden...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5 mr-2" />
                    Verzenden naar klant
                  </>
                )}
              </Button>
            )}

            <Button
              variant="outline"
              size="lg"
              onClick={handleDownloadPDF}
              disabled={generatingPDF}
              className="flex-1"
            >
              {generatingPDF ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Genereren...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </>
              )}
            </Button>

            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              size="lg"
            >
              Sluiten
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WorkOrderDetailDialog;
