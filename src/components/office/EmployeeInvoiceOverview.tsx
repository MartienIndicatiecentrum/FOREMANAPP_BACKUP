import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  FileText,
  Euro,
  Calendar,
  Loader2,
  Building2,
  RefreshCw,
  Eye,
  Send,
  CheckCircle,
  Download,
  Mail,
} from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import WeeklyStatementDetail from './WeeklyStatementDetail';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
  approved_at: string | null;
}

const EmployeeInvoiceOverview = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statements, setStatements] = useState<WeeklyStatement[]>([]);
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  useEffect(() => {
    fetchStatements();
  }, []);

  const fetchStatements = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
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
          approved_at,
          project:projects(
            name,
            client:clients(name)
          )
        `)
        .in('status', ['APPROVED', 'SENT', 'PAID'])
        .order('year', { ascending: false })
        .order('week_number', { ascending: false })
        .limit(100);

      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      setStatements(data || []);
    } catch (err: any) {
      console.error('Error fetching statements:', err);
      setError(err.message || 'Kon facturen niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon facturen niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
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

  const handleStatusUpdate = async (statementId: string, newStatus: 'SENT' | 'PAID') => {
    try {
      const { error: updateError } = await supabase
        .from('weekly_statements')
        .update({ status: newStatus })
        .eq('id', statementId);

      if (updateError) throw updateError;

      toast({
        title: 'Status bijgewerkt',
        description: `Factuur status gewijzigd naar ${newStatus === 'SENT' ? 'Verzonden' : 'Betaald'}`,
      });

      // Refresh the list
      fetchStatements();
    } catch (err: any) {
      console.error('Error updating status:', err);
      toast({
        title: 'Fout bij bijwerken',
        description: err.message || 'Kon status niet bijwerken',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadPDF = async (statement: WeeklyStatement) => {
    try {
      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.text('FACTUUR', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.text(`Week ${statement.week_number} - ${statement.year}`, 105, 28, { align: 'center' });
      doc.text(
        `${format(new Date(statement.week_start), 'd MMM', { locale: nl })} - ${format(new Date(statement.week_end), 'd MMM yyyy', { locale: nl })}`,
        105,
        34,
        { align: 'center' }
      );

      // Client info
      doc.setFontSize(12);
      doc.text('Klant:', 20, 50);
      doc.setFontSize(10);
      doc.text(statement.project.client.name, 20, 56);
      doc.text(statement.project.name, 20, 62);

      // Status
      doc.setFontSize(10);
      doc.text(`Status: ${statement.status}`, 150, 50);
      if (statement.approved_at) {
        doc.text(
          `Goedgekeurd: ${format(new Date(statement.approved_at), 'd MMMM yyyy', { locale: nl })}`,
          150,
          56
        );
      }

      // Summary table
      autoTable(doc, {
        startY: 75,
        head: [['Omschrijving', 'Bedrag']],
        body: [
          ['Totaal uren', `${statement.total_hours.toFixed(2)}u`],
          ['Personeelskosten', formatCurrency(statement.total_staff_costs)],
          ['Materieelkosten', formatCurrency(statement.total_machine_costs)],
        ],
        theme: 'plain',
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] },
      });

      // Totals
      const finalY = (doc as any).lastAutoTable.finalY + 10;

      autoTable(doc, {
        startY: finalY,
        body: [
          ['Subtotaal', formatCurrency(statement.total_costs)],
          [`BTW (${statement.btw_percentage}%)`, formatCurrency(statement.btw_amount)],
          ['Totaal incl. BTW', formatCurrency(statement.total_including_btw)],
        ],
        theme: 'plain',
        styles: { fontSize: 11 },
        bodyStyles: { fontStyle: 'bold' },
      });

      // Save PDF
      const filename = `Factuur_Week${statement.week_number}_${statement.year}_${statement.project.client.name.replace(/\s/g, '_')}.pdf`;
      doc.save(filename);

      toast({
        title: 'PDF gedownload',
        description: `Factuur is opgeslagen als ${filename}`,
      });
    } catch (err: any) {
      console.error('Error generating PDF:', err);
      toast({
        title: 'Fout bij PDF generatie',
        description: err.message || 'Kon PDF niet genereren',
        variant: 'destructive',
      });
    }
  };

  const handleSendEmail = async (statement: WeeklyStatement) => {
    try {
      // Generate PDF as base64
      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.text('FACTUUR', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.text(`Week ${statement.week_number} - ${statement.year}`, 105, 28, { align: 'center' });
      doc.text(
        `${format(new Date(statement.week_start), 'd MMM', { locale: nl })} - ${format(new Date(statement.week_end), 'd MMM yyyy', { locale: nl })}`,
        105,
        34,
        { align: 'center' }
      );

      // Client info
      doc.setFontSize(12);
      doc.text('Klant:', 20, 50);
      doc.setFontSize(10);
      doc.text(statement.project.client.name, 20, 56);
      doc.text(statement.project.name, 20, 62);

      // Status
      doc.setFontSize(10);
      doc.text(`Status: ${statement.status}`, 150, 50);
      if (statement.approved_at) {
        doc.text(
          `Goedgekeurd: ${format(new Date(statement.approved_at), 'd MMMM yyyy', { locale: nl })}`,
          150,
          56
        );
      }

      // Summary table
      autoTable(doc, {
        startY: 75,
        head: [['Omschrijving', 'Bedrag']],
        body: [
          ['Totaal uren', `${statement.total_hours.toFixed(2)}u`],
          ['Personeelskosten', formatCurrency(statement.total_staff_costs)],
          ['Materieelkosten', formatCurrency(statement.total_machine_costs)],
        ],
        theme: 'plain',
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] },
      });

      // Totals
      const finalY = (doc as any).lastAutoTable.finalY + 10;

      autoTable(doc, {
        startY: finalY,
        body: [
          ['Subtotaal', formatCurrency(statement.total_costs)],
          [`BTW (${statement.btw_percentage}%)`, formatCurrency(statement.btw_amount)],
          ['Totaal incl. BTW', formatCurrency(statement.total_including_btw)],
        ],
        theme: 'plain',
        styles: { fontSize: 11 },
        bodyStyles: { fontStyle: 'bold' },
      });

      // Get PDF as base64
      const pdfBase64 = doc.output('datauristring').split(',')[1];

      // Prepare invoice data
      const invoiceData = {
        week_number: statement.week_number,
        year: statement.year,
        week_start: format(new Date(statement.week_start), 'd MMM yyyy', { locale: nl }),
        week_end: format(new Date(statement.week_end), 'd MMM yyyy', { locale: nl }),
        client_name: statement.project.client.name,
        project_name: statement.project.name,
        total_hours: statement.total_hours.toFixed(2),
        total_staff_costs: statement.total_staff_costs,
        total_machine_costs: statement.total_machine_costs,
        total_costs: statement.total_costs,
        btw_percentage: statement.btw_percentage,
        btw_amount: statement.btw_amount,
        total_including_btw: statement.total_including_btw,
        invoice_date: format(new Date(), 'd MMMM yyyy', { locale: nl }),
        notes: '',
      };

      // Call Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('send-invoice-email', {
        body: {
          to: 'klant@example.com', // TODO: Get from client table
          invoiceData,
          pdfBase64,
        },
      });

      if (error) throw error;

      toast({
        title: 'Email verzonden',
        description: `Factuur voor Week ${statement.week_number} - ${statement.year} is verzonden naar ${statement.project.client.name}`,
      });

      // Mark as SENT after successful email
      await handleStatusUpdate(statement.id, 'SENT');
    } catch (err: any) {
      console.error('Error sending email:', err);
      toast({
        title: 'Fout bij versturen',
        description: err.message || 'Kon email niet versturen. Zorg dat de Edge Function is gedeployed.',
        variant: 'destructive',
      });
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState message="Facturen laden..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        title="Fout bij laden facturen"
        message={error}
        onRetry={fetchStatements}
      />
    );
  }

  // Empty state
  if (statements.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Geen facturen"
        description="Er zijn nog geen goedgekeurde afrekenstaten beschikbaar voor facturering. Keur eerst afrekenstaten goed in de Afrekenstaten tab."
        action={{
          label: 'Vernieuwen',
          onClick: fetchStatements,
        }}
      />
    );
  }

  // Success - show statements as invoices
  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Header with refresh button */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground">
              {statements.length} factuur{statements.length !== 1 ? 'en' : ''} beschikbaar
            </p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={fetchStatements}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Vernieuwen
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Haal de nieuwste facturen op</p>
            </TooltipContent>
          </Tooltip>
        </div>

      {/* Statement/Invoice cards */}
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
                {statement.approved_at && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Goedgekeurd op: {format(new Date(statement.approved_at), 'd MMMM yyyy', { locale: nl })}
                  </div>
                )}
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
              {/* Download & Email buttons - available for all statuses */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownloadPDF(statement)}
                  >
                    <Download className="h-4 w-4 mr-1" aria-hidden="true" />
                    PDF
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Download factuur als PDF bestand</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSendEmail(statement)}
                  >
                    <Mail className="h-4 w-4 mr-1" aria-hidden="true" />
                    Email
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Verstuur factuur per email naar klant</p>
                </TooltipContent>
              </Tooltip>

              {/* Status-specific action buttons */}
              {statement.status === 'APPROVED' && (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusUpdate(statement.id, 'SENT')}
                      >
                        <Send className="h-4 w-4 mr-1" aria-hidden="true" />
                        Markeer als Verzonden
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Markeer deze factuur als verzonden naar klant</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedStatementId(statement.id);
                          setDetailDialogOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                        Details
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Bekijk volledige details en urenverantwoording</p>
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
              {statement.status === 'SENT' && (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleStatusUpdate(statement.id, 'PAID')}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" aria-hidden="true" />
                        Markeer als Betaald
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Markeer deze factuur als betaald door klant</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedStatementId(statement.id);
                          setDetailDialogOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                        Details
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Bekijk volledige details en urenverantwoording</p>
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
              {statement.status === 'PAID' && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedStatementId(statement.id);
                        setDetailDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                      Details
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Bekijk volledige details en urenverantwoording</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Detail Dialog */}
      {selectedStatementId && (
        <WeeklyStatementDetail
          statementId={selectedStatementId}
          open={detailDialogOpen}
          onOpenChange={setDetailDialogOpen}
          onApproved={() => {
            // Refresh the list after any changes
            fetchStatements();
          }}
        />
      )}
      </div>
    </TooltipProvider>
  );
};

export default EmployeeInvoiceOverview;
