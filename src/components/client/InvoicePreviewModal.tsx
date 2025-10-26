import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Mail, Download, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import WorkOrderPDF from '@/components/pdf/WorkOrderPDF';
import { generatePDFBlob, downloadPDF } from '@/lib/pdf-utils';

interface InvoicePreviewModalProps {
  workOrder: {
    id: string;
    work_order_number: string;
    status: string;
    client_id: string;
    total_costs: number;
    btw_percentage: number;
    btw_amount: number;
    total_including_btw: number;
    sent_at: string | null;
    approved_at: string | null;
    rejected_at: string | null;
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
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEmailSent?: () => void;
}

const InvoicePreviewModal = ({ workOrder, open, onOpenChange, onEmailSent }: InvoicePreviewModalProps) => {
  const { toast } = useToast();
  const [customerEmail, setCustomerEmail] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  // Generate PDF preview when modal opens
  useEffect(() => {
    if (open && workOrder) {
      generatePDFPreview();
    }

    // Cleanup PDF URL when modal closes
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [open, workOrder]);

  const generatePDFPreview = async () => {
    setGeneratingPreview(true);
    try {
      console.log('[InvoicePreviewModal] Generating PDF preview...');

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

      // Generate PDF component as invoice
      const pdfComponent = (
        <WorkOrderPDF
          workOrder={workOrder}
          weeklyStatement={workOrder.weekly_statement}
          project={workOrder.weekly_statement.project}
          client={clientData}
          company={companyData}
          isInvoice={true}
        />
      );

      // Generate blob and create URL for preview
      const blob = await generatePDFBlob(pdfComponent);
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);

      // Create base64 for attachment
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      setPdfBase64(base64);

      console.log('[InvoicePreviewModal] PDF preview generated successfully');
    } catch (error: any) {
      console.error('[InvoicePreviewModal] Error generating preview:', error);
      toast({
        title: 'Fout bij preview',
        description: 'Kon PDF preview niet genereren',
        variant: 'destructive',
      });
    } finally {
      setGeneratingPreview(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      console.log('[InvoicePreviewModal] Downloading PDF...');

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

      // Generate PDF component as invoice
      const pdfComponent = (
        <WorkOrderPDF
          workOrder={workOrder}
          weeklyStatement={workOrder.weekly_statement}
          project={workOrder.weekly_statement.project}
          client={clientData}
          company={companyData}
          isInvoice={true}
        />
      );

      const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;
      const filename = `${invoiceNumber}.pdf`;
      await downloadPDF(pdfComponent, filename);

      toast({
        title: 'PDF gedownload',
        description: `${invoiceNumber} is succesvol gedownload.`,
      });
    } catch (error: any) {
      console.error('[InvoicePreviewModal] Error downloading PDF:', error);
      toast({
        title: 'Fout bij downloaden',
        description: error.message || 'Kon PDF niet downloaden',
        variant: 'destructive',
      });
    } finally {
      setDownloadingPDF(false);
    }
  };

  const handleSendEmail = async () => {
    if (!customerEmail.trim()) {
      toast({
        title: 'Email vereist',
        description: 'Voer een geldig e-mailadres in',
        variant: 'destructive',
      });
      return;
    }

    if (verificationCode !== '1234') {
      toast({
        title: 'Ongeldige code',
        description: 'De verificatiecode is onjuist',
        variant: 'destructive',
      });
      return;
    }

    setSendingEmail(true);
    try {
      console.log('[InvoicePreviewModal] Sending invoice email...');

      const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;

      const { data, error } = await supabase.functions.invoke('send-invoice', {
        body: {
          workOrderId: workOrder.id,
          customerEmail: customerEmail.trim(),
          invoiceNumber,
          customMessage: emailMessage.trim() || undefined,
          pdfBase64: pdfBase64 || undefined,
        },
      });

      if (error) throw error;

      console.log('[InvoicePreviewModal] Email sent successfully:', data);

      toast({
        title: 'Factuur verzonden',
        description: `Factuur is succesvol verzonden naar ${customerEmail}`,
      });

      // Reset form
      setCustomerEmail('');
      setEmailMessage('');
      setVerificationCode('');

      // Call callback and close modal
      onEmailSent?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('[InvoicePreviewModal] Error sending email:', error);
      toast({
        title: 'Fout bij verzenden',
        description: error.message || 'Kon factuur niet verzenden',
        variant: 'destructive',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const invoiceNumber = `FACT-${new Date().getFullYear()}-${workOrder.work_order_number.split('-').pop()}`;
  const defaultSubject = `Factuur ${invoiceNumber} - ${workOrder.weekly_statement.project.name}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Factuur Versturen - {invoiceNumber}
          </DialogTitle>
          <DialogDescription>
            Bekijk de factuur en verstuur deze naar de klant
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: PDF Preview */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">PDF Preview</Label>
              <p className="text-sm text-muted-foreground">
                Voorbeeld van de factuur die verzonden wordt
              </p>
            </div>

            <div className="border rounded-lg bg-gray-50 overflow-hidden" style={{ height: '600px' }}>
              {generatingPreview ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">PDF preview genereren...</p>
                  </div>
                </div>
              ) : pdfUrl ? (
                <iframe
                  src={pdfUrl}
                  className="w-full h-full border-0"
                  title="Invoice Preview"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-muted-foreground">Geen preview beschikbaar</p>
                </div>
              )}
            </div>

            <Button
              variant="outline"
              onClick={handleDownloadPDF}
              disabled={downloadingPDF || generatingPreview}
              className="w-full"
            >
              {downloadingPDF ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Downloaden...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </>
              )}
            </Button>
          </div>

          {/* Right Column: Email Form */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">Email Versturen</Label>
              <p className="text-sm text-muted-foreground">
                Vul de gegevens in om de factuur te verzenden
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="customer-email">Email Adres Klant *</Label>
                <Input
                  id="customer-email"
                  type="email"
                  placeholder="klant@voorbeeld.nl"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  disabled={sendingEmail}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="email-subject">Onderwerp</Label>
                <Input
                  id="email-subject"
                  type="text"
                  value={defaultSubject}
                  disabled
                  className="mt-2 bg-gray-50"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Onderwerp wordt automatisch gegenereerd
                </p>
              </div>

              <div>
                <Label htmlFor="email-message">Bericht (optioneel)</Label>
                <Textarea
                  id="email-message"
                  placeholder="Voeg een persoonlijk bericht toe aan de email..."
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  disabled={sendingEmail}
                  rows={4}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="verification-code">Verificatiecode *</Label>
                <Input
                  id="verification-code"
                  type="text"
                  placeholder="Voer verificatiecode in"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  disabled={sendingEmail}
                  className="mt-2"
                  maxLength={4}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Test code: 1234
                </p>
              </div>

              <div className="pt-4 flex gap-3">
                <Button
                  onClick={handleSendEmail}
                  disabled={sendingEmail || !customerEmail.trim() || !verificationCode}
                  className="flex-1"
                  size="lg"
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verzenden...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 mr-2" />
                      Verstuur Email
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={sendingEmail}
                  size="lg"
                >
                  Annuleren
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoicePreviewModal;
