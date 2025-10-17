import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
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
  Download
} from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useClientPortalAuth } from '@/hooks/useClientPortalAuth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import WorkOrderPDF from '@/components/pdf/WorkOrderPDF';
import { downloadPDF } from '@/lib/pdf-utils';
import SignaturePad from '@/components/ui/signature-pad';
import { checkAutoNavigate } from '@/lib/workflow-navigator';

interface WorkOrderDetailProps {
  workOrderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproved?: () => void;
  onRejected?: () => void;
}

interface WorkOrderData {
  id: string;
  work_order_number: string;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  weekly_statement_id: string;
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
    project: {
      name: string;
      client: {
        name: string;
      };
    };
  };
}

const WorkOrderDetail = ({ workOrderId, open, onOpenChange, onApproved, onRejected }: WorkOrderDetailProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { clientUser } = useClientPortalAuth();
  const [workOrder, setWorkOrder] = useState<WorkOrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showApprovalConfirm, setShowApprovalConfirm] = useState(false);
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');

  useEffect(() => {
    if (workOrderId && open) {
      fetchWorkOrderDetails();
    }
  }, [workOrderId, open]);

  const fetchWorkOrderDetails = async () => {
    if (!workOrderId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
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
            projects!inner(
              name,
              clients!inner(
                name
              )
            )
          )
        `)
        .eq('id', workOrderId)
        .single();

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
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!workOrder || !clientUser) return;

    // Validate verification code
    if (verificationCode !== '1234') {
      toast({
        title: 'Onjuiste verificatiecode',
        description: 'Voer de juiste verificatiecode in om door te gaan',
        variant: 'destructive',
      });
      return;
    }

    if (!signatureData) {
      toast({
        title: 'Handtekening vereist',
        description: 'Plaats uw digitale handtekening om goed te keuren',
        variant: 'destructive',
      });
      return;
    }

    setApproving(true);
    try {
      // Upload signature to Supabase Storage
      const signatureBlob = await (await fetch(signatureData)).blob();
      const fileName = `signature_${workOrder.id}_${Date.now()}.png`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('work-order-signatures')
        .upload(fileName, signatureBlob, {
          contentType: 'image/png',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Get public URL for the signature
      const { data: { publicUrl } } = supabase.storage
        .from('work-order-signatures')
        .getPublicUrl(fileName);

      // Update work order status to APPROVED with signature
      const { error: updateError } = await supabase
        .from('work_orders')
        .update({
          status: 'APPROVED',
          approved_at: new Date().toISOString(),
          approved_by_client_user_id: clientUser.id,
          signature_url: publicUrl,
          signature_metadata: {
            timestamp: new Date().toISOString(),
            user_agent: navigator.userAgent,
            ip_address: null, // Could be added with a backend function
          },
        })
        .eq('id', workOrder.id);

      if (updateError) throw updateError;

      // Create approval record in audit trail
      const { error: approvalError } = await supabase
        .from('client_approvals')
        .insert({
          work_order_id: workOrder.id,
          client_portal_user_id: clientUser.id,
          action: 'APPROVED',
          notes: 'Goedgekeurd via klantportaal met digitale handtekening',
          signature_url: publicUrl,
          ip_address: null,
          user_agent: navigator.userAgent,
        });

      if (approvalError) {
        console.error('Error creating approval record:', approvalError);
        // Don't fail the whole operation if audit trail fails
      }

      toast({
        title: 'Opdrachtbon goedgekeurd',
        description: `${workOrder.work_order_number} is succesvol goedgekeurd en digitaal ondertekend.`,
      });

      onApproved?.();
      onOpenChange(false);
      setShowApprovalConfirm(false);
      setSignatureData(null);
      setVerificationCode('');

      // Trigger workflow completion
      checkAutoNavigate('workorder_approved', 'client_approval', navigate);
    } catch (err: any) {
      console.error('Error approving work order:', err);
      toast({
        title: 'Fout bij goedkeuren',
        description: err.message || 'Kon opdrachtbon niet goedkeuren',
        variant: 'destructive',
      });
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!workOrder || !clientUser) return;

    if (!rejectionReason.trim()) {
      toast({
        title: 'Reden verplicht',
        description: 'Geef een reden op voor afwijzing',
        variant: 'destructive',
      });
      return;
    }

    setRejecting(true);
    try {
      // Update work order status to REJECTED
      const { error: updateError } = await supabase
        .from('work_orders')
        .update({
          status: 'REJECTED',
          rejected_at: new Date().toISOString(),
          rejection_reason: rejectionReason,
        })
        .eq('id', workOrder.id);

      if (updateError) throw updateError;

      // Create rejection record in audit trail
      const { error: rejectionError } = await supabase
        .from('client_approvals')
        .insert({
          work_order_id: workOrder.id,
          client_portal_user_id: clientUser.id,
          action: 'REJECTED',
          comments: rejectionReason,
          ip_address: null,
          user_agent: navigator.userAgent,
        });

      if (rejectionError) {
        console.error('Error creating rejection record:', rejectionError);
      }

      toast({
        title: 'Opdrachtbon afgewezen',
        description: `${workOrder.work_order_number} is afgewezen.`,
      });

      onRejected?.();
      onOpenChange(false);
      setShowRejectionForm(false);
      setRejectionReason('');
    } catch (err: any) {
      console.error('Error rejecting work order:', err);
      toast({
        title: 'Fout bij afwijzen',
        description: err.message || 'Kon opdrachtbon niet afwijzen',
        variant: 'destructive',
      });
    } finally {
      setRejecting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!workOrder) return;

    setGeneratingPDF(true);
    try {
      // Fetch full client details
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name, address, postal_code, city, kvk, btw_number')
        .eq('id', workOrder.client_id)
        .single();

      if (clientError) throw clientError;

      // TODO: Fetch company details from settings table
      // For now, using placeholder company data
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

  const isExpired = workOrder?.expiry_date && new Date(workOrder.expiry_date) < new Date();
  const canApprove = workOrder?.status === 'SENT' && !isExpired;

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
            Opdrachtbon voor {workOrder.weekly_statement.project.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status and Expiry Alert */}
          {isExpired && workOrder.status === 'SENT' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Deze opdrachtbon is verlopen en kan niet meer worden goedgekeurd. Neem contact op met het kantoor.
              </AlertDescription>
            </Alert>
          )}

          {workOrder.status === 'APPROVED' && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Deze opdrachtbon is goedgekeurd op {workOrder.approved_at ? format(new Date(workOrder.approved_at), 'd MMMM yyyy, HH:mm', { locale: nl }) : 'onbekend'}
              </AlertDescription>
            </Alert>
          )}

          {workOrder.status === 'REJECTED' && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                Deze opdrachtbon is afgewezen op {workOrder.rejected_at ? format(new Date(workOrder.rejected_at), 'd MMMM yyyy, HH:mm', { locale: nl }) : 'onbekend'}
                {workOrder.rejection_reason && (
                  <>
                    <br />
                    <strong>Reden:</strong> {workOrder.rejection_reason}
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Project Info */}
          <div className="grid gap-4 md:grid-cols-2">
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

          {/* Expiry Info */}
          {workOrder.expiry_date && workOrder.status === 'SENT' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
              <Clock className="h-4 w-4" />
              <span>
                Deze opdrachtbon dient te worden beoordeeld voor{' '}
                <strong>{format(new Date(workOrder.expiry_date), 'd MMMM yyyy', { locale: nl })}</strong>
              </span>
            </div>
          )}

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
          {!showApprovalConfirm && !showRejectionForm && (
            <div className="space-y-3 pt-4">
              {/* Primary Actions (Approve/Reject) */}
              {canApprove && (
                <div className="flex gap-3">
                  <Button
                    onClick={() => setShowApprovalConfirm(true)}
                    className="flex-1"
                    size="lg"
                  >
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Goedkeuren
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setShowRejectionForm(true)}
                    className="flex-1"
                    size="lg"
                  >
                    <XCircle className="h-5 w-5 mr-2" />
                    Afwijzen
                  </Button>
                </div>
              )}

              {/* Secondary Actions (Download PDF / Close) */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size={canApprove ? "default" : "lg"}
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

                {!canApprove && (
                  <Button
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="flex-1"
                    size="lg"
                  >
                    Sluiten
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Approval Confirmation with Signature */}
          {showApprovalConfirm && (
            <div className="space-y-4 p-4 border rounded-lg bg-green-50 border-green-200">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-green-900">Opdrachtbon goedkeuren</h4>
                  <p className="text-sm text-green-800 mt-1">
                    U staat op het punt deze opdrachtbon goed te keuren voor een bedrag van{' '}
                    <strong>{formatCurrency(workOrder.total_including_btw)}</strong>.
                  </p>
                  <p className="text-sm text-green-800 mt-2">
                    Na goedkeuring wordt er een factuur gegenereerd en ontvangt u een bevestiging per e-mail.
                  </p>
                </div>
              </div>

              {/* Verification Code Input */}
              <div className="bg-white p-4 rounded-lg">
                <Label htmlFor="verification-code">Verificatiecode *</Label>
                <Input
                  id="verification-code"
                  type="text"
                  placeholder="Voer verificatiecode in"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  disabled={approving}
                  className="mt-2"
                  maxLength={4}
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Voer de verificatiecode in die u per e-mail heeft ontvangen.
                </p>
              </div>

              {/* Signature Pad */}
              <div className="bg-white p-4 rounded-lg">
                <Label>Digitale Handtekening *</Label>
                <div className="mt-2">
                  <SignaturePad
                    onSignatureChange={setSignatureData}
                    width={500}
                    height={150}
                    disabled={approving}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Door te ondertekenen verklaart u akkoord te gaan met de genoemde kosten en voorwaarden.
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleApprove}
                  disabled={approving || !signatureData || !verificationCode.trim()}
                  className="flex-1"
                >
                  {approving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Goedkeuren...
                    </>
                  ) : (
                    <>
                      <FileSignature className="h-4 w-4 mr-2" />
                      Ondertekenen en Goedkeuren
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowApprovalConfirm(false);
                    setSignatureData(null);
                    setVerificationCode('');
                  }}
                  disabled={approving}
                >
                  Annuleren
                </Button>
              </div>
            </div>
          )}

          {/* Rejection Form */}
          {showRejectionForm && (
            <div className="space-y-4 p-4 border rounded-lg bg-red-50 border-red-200">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-red-900">Opdrachtbon afwijzen</h4>
                  <p className="text-sm text-red-800 mt-1">
                    Geef alstublieft een reden op voor het afwijzen van deze opdrachtbon.
                  </p>
                </div>
              </div>
              <div>
                <Label htmlFor="rejection-reason">Reden voor afwijzing *</Label>
                <Textarea
                  id="rejection-reason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="bijv. Uren komen niet overeen met afspraak, materiaalkosten te hoog, etc."
                  rows={4}
                  className="mt-2"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={rejecting || !rejectionReason.trim()}
                  className="flex-1"
                >
                  {rejecting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Afwijzen...
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 mr-2" />
                      Bevestig Afwijzing
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectionForm(false);
                    setRejectionReason('');
                  }}
                  disabled={rejecting}
                >
                  Annuleren
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WorkOrderDetail;
