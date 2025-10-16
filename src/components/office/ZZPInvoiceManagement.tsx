import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  FileText,
  Check,
  X,
  Euro,
  Calendar,
  User,
  Loader2,
  Eye,
  Download,
  Search,
  Plus
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import ZzpInvoiceGenerator from './ZzpInvoiceGenerator';

type InvoiceStatus = 'DRAFT' | 'SENT' | 'APPROVED' | 'PAID' | 'CANCELLED' | 'DISPUTED';

interface ZZPInvoice {
  id: string;
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  staff_id: string | null;
  staff_snapshot: any;
  status: InvoiceStatus | null;
  subtotal: number | null;
  btw_percentage: number | null;
  btw_amount: number | null;
  total: number | null;
  period_start: string | null;
  period_end: string | null;
  notes: string | null;
  internal_notes: string | null;
  payment_date: string | null;
  payment_method: string | null;
  payment_reference: string | null;
  approved_at: string | null;
  approved_by: string | null;
  created_at: string | null;
  line_items: any;
  attachments: any;
}

interface Staff {
  id: string;
  full_name: string;
  email: string | null;
  zzp_company_name: string | null;
}

const ZZPInvoiceManagement = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<ZZPInvoice[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<ZZPInvoice | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'manage'>('create');

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterStaff, setFilterStaff] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Approval/Payment state
  const [approving, setApproving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [paymentReference, setPaymentReference] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invoicesRes, staffRes] = await Promise.all([
        supabase
          .from('v_zzp_invoices')
          .select('*')
          .order('invoice_date', { ascending: false }),
        supabase
          .from('staff')
          .select('id, full_name, email, zzp_company_name')
          .not('zzp', 'is', null)
          .eq('active', true),
      ]);

      if (invoicesRes.data) setInvoices(invoicesRes.data as ZZPInvoice[]);
      if (staffRes.data) setStaff(staffRes.data as Staff[]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon ZZP facturen niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (invoiceId: string) => {
    setApproving(true);
    try {
      const { error } = await supabase
        .from('v_zzp_invoices')
        .update({
          status: 'APPROVED',
          approved_at: new Date().toISOString(),
          approved_by: (await supabase.auth.getUser()).data.user?.id,
        })
        .eq('id', invoiceId);

      if (error) throw error;

      toast({
        title: 'Factuur goedgekeurd',
        description: 'De factuur is succesvol goedgekeurd',
      });

      fetchData();
      setDetailDialogOpen(false);
    } catch (error: any) {
      console.error('Error approving invoice:', error);
      toast({
        title: 'Fout bij goedkeuren',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setApproving(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!selectedInvoice) return;

    if (!paymentDate || !paymentMethod || !paymentReference) {
      toast({
        title: 'Validatiefout',
        description: 'Vul alle betalingsgegevens in',
        variant: 'destructive',
      });
      return;
    }

    setPaying(true);
    try {
      const { error } = await supabase
        .from('v_zzp_invoices')
        .update({
          status: 'PAID',
          payment_date: paymentDate,
          payment_method: paymentMethod,
          payment_reference: paymentReference,
        })
        .eq('id', selectedInvoice.id);

      if (error) throw error;

      toast({
        title: 'Factuur betaald',
        description: 'De factuur is gemarkeerd als betaald',
      });

      fetchData();
      setDetailDialogOpen(false);
      setPaymentDate('');
      setPaymentMethod('BANK_TRANSFER');
      setPaymentReference('');
    } catch (error: any) {
      console.error('Error marking as paid:', error);
      toast({
        title: 'Fout bij betalen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setPaying(false);
    }
  };

  const handleReject = async (invoiceId: string) => {
    try {
      const { error } = await supabase
        .from('v_zzp_invoices')
        .update({
          status: 'DISPUTED',
        })
        .eq('id', invoiceId);

      if (error) throw error;

      toast({
        title: 'Factuur afgekeurd',
        description: 'De factuur is gemarkeerd als betwist',
      });

      fetchData();
      setDetailDialogOpen(false);
    } catch (error: any) {
      console.error('Error rejecting invoice:', error);
      toast({
        title: 'Fout bij afkeuren',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: InvoiceStatus | null) => {
    const statusConfig = {
      DRAFT: { label: 'Concept', variant: 'secondary' as const },
      SENT: { label: 'Verzonden', variant: 'default' as const },
      APPROVED: { label: 'Goedgekeurd', variant: 'default' as const },
      PAID: { label: 'Betaald', variant: 'default' as const },
      CANCELLED: { label: 'Geannuleerd', variant: 'destructive' as const },
      DISPUTED: { label: 'Betwist', variant: 'destructive' as const },
    };

    const config = status ? statusConfig[status] : { label: 'Onbekend', variant: 'secondary' as const };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getStaffName = (staffId: string | null) => {
    if (!staffId) return '-';
    const staffMember = staff.find(s => s.id === staffId);
    return staffMember?.zzp_company_name || staffMember?.full_name || '-';
  };

  const filteredInvoices = invoices.filter(invoice => {
    if (filterStatus !== 'all' && invoice.status !== filterStatus) return false;
    if (filterStaff !== 'all' && invoice.staff_id !== filterStaff) return false;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const matchesNumber = invoice.invoice_number?.toLowerCase().includes(search);
      const matchesName = getStaffName(invoice.staff_id).toLowerCase().includes(search);
      if (!matchesNumber && !matchesName) return false;
    }

    return true;
  });

  if (loading && activeTab === 'manage') {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex border-b">
        <button
          onClick={() => setActiveTab('create')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'create'
              ? 'border-b-2 border-primary text-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Plus className="inline h-4 w-4 mr-2" />
          Factuur Aanmaken
        </button>
        <button
          onClick={() => setActiveTab('manage')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'manage'
              ? 'border-b-2 border-primary text-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText className="inline h-4 w-4 mr-2" />
          Facturen Beheren
        </button>
      </div>

      {/* Create Tab */}
      {activeTab === 'create' && (
        <ZzpInvoiceGenerator onSuccess={() => {
          setActiveTab('manage');
          fetchData();
        }} />
      )}

      {/* Manage Tab */}
      {activeTab === 'manage' && (
        <>
          {/* Filters */}
          <Card className="p-4 bg-muted/30">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Zoeken</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Factuurnummer of ZZP'er..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle statussen</SelectItem>
                <SelectItem value="SENT">Verzonden</SelectItem>
                <SelectItem value="APPROVED">Goedgekeurd</SelectItem>
                <SelectItem value="PAID">Betaald</SelectItem>
                <SelectItem value="DISPUTED">Betwist</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>ZZP'er</Label>
            <Select value={filterStaff} onValueChange={setFilterStaff}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle ZZP'ers</SelectItem>
                {staff.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.zzp_company_name || s.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Invoice List */}
      {filteredInvoices.length === 0 ? (
        <Card className="p-8">
          <div className="text-center text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Geen facturen gevonden</p>
          </div>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Factuurnummer</TableHead>
                <TableHead>ZZP'er</TableHead>
                <TableHead>Factuurdatum</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead>Bedrag</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[120px]">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">
                    {invoice.invoice_number || '-'}
                  </TableCell>
                  <TableCell>
                    {getStaffName(invoice.staff_id)}
                  </TableCell>
                  <TableCell>
                    {invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('nl-NL') : '-'}
                  </TableCell>
                  <TableCell>
                    {invoice.period_start && invoice.period_end
                      ? `${new Date(invoice.period_start).toLocaleDateString('nl-NL')} - ${new Date(invoice.period_end).toLocaleDateString('nl-NL')}`
                      : '-'}
                  </TableCell>
                  <TableCell>
                    {invoice.total ? `€ ${invoice.total.toFixed(2)}` : '-'}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(invoice.status)}
                  </TableCell>
                  <TableCell>
                    <Dialog open={detailDialogOpen && selectedInvoice?.id === invoice.id} onOpenChange={(open) => {
                      setDetailDialogOpen(open);
                      if (open) setSelectedInvoice(invoice);
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>Factuur Details</DialogTitle>
                          <DialogDescription>
                            {invoice.invoice_number || 'Geen factuurnummer'}
                          </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-6">
                          {/* Basic Info */}
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="text-muted-foreground">ZZP'er</Label>
                              <p className="font-medium">{getStaffName(invoice.staff_id)}</p>
                            </div>
                            <div>
                              <Label className="text-muted-foreground">Status</Label>
                              <div className="mt-1">{getStatusBadge(invoice.status)}</div>
                            </div>
                            <div>
                              <Label className="text-muted-foreground">Factuurdatum</Label>
                              <p className="font-medium">
                                {invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('nl-NL') : '-'}
                              </p>
                            </div>
                            <div>
                              <Label className="text-muted-foreground">Vervaldatum</Label>
                              <p className="font-medium">
                                {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('nl-NL') : '-'}
                              </p>
                            </div>
                          </div>

                          {/* Period */}
                          <div>
                            <Label className="text-muted-foreground">Periode</Label>
                            <p className="font-medium">
                              {invoice.period_start && invoice.period_end
                                ? `${new Date(invoice.period_start).toLocaleDateString('nl-NL')} - ${new Date(invoice.period_end).toLocaleDateString('nl-NL')}`
                                : '-'}
                            </p>
                          </div>

                          {/* Amounts */}
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span>Subtotaal</span>
                              <span className="font-medium">€ {invoice.subtotal?.toFixed(2) || '0.00'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>BTW ({invoice.btw_percentage || 0}%)</span>
                              <span className="font-medium">€ {invoice.btw_amount?.toFixed(2) || '0.00'}</span>
                            </div>
                            <div className="flex justify-between text-lg font-bold border-t pt-2">
                              <span>Totaal</span>
                              <span>€ {invoice.total?.toFixed(2) || '0.00'}</span>
                            </div>
                          </div>

                          {/* Notes */}
                          {invoice.notes && (
                            <div>
                              <Label className="text-muted-foreground">Notities</Label>
                              <p className="mt-1 text-sm whitespace-pre-wrap">{invoice.notes}</p>
                            </div>
                          )}

                          {invoice.internal_notes && (
                            <div>
                              <Label className="text-muted-foreground">Interne notities</Label>
                              <p className="mt-1 text-sm whitespace-pre-wrap">{invoice.internal_notes}</p>
                            </div>
                          )}

                          {/* Payment Info (if paid) */}
                          {invoice.status === 'PAID' && (
                            <div className="border-t pt-4">
                              <h4 className="font-semibold mb-2">Betalingsinformatie</h4>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <Label className="text-muted-foreground">Betaaldatum</Label>
                                  <p>{invoice.payment_date ? new Date(invoice.payment_date).toLocaleDateString('nl-NL') : '-'}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Betaalmethode</Label>
                                  <p>{invoice.payment_method || '-'}</p>
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-muted-foreground">Betalingsreferentie</Label>
                                  <p>{invoice.payment_reference || '-'}</p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Actions for SENT invoices */}
                          {invoice.status === 'SENT' && (
                            <div className="border-t pt-4 space-y-4">
                              <h4 className="font-semibold">Actie ondernemen</h4>
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => handleApprove(invoice.id)}
                                  disabled={approving}
                                  className="flex-1"
                                >
                                  {approving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                  <Check className="mr-2 h-4 w-4" />
                                  Goedkeuren
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() => handleReject(invoice.id)}
                                  className="flex-1"
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Afkeuren
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Payment form for APPROVED invoices */}
                          {invoice.status === 'APPROVED' && (
                            <div className="border-t pt-4 space-y-4">
                              <h4 className="font-semibold">Betaling registreren</h4>
                              <div className="space-y-4">
                                <div className="space-y-2">
                                  <Label>Betaaldatum</Label>
                                  <Input
                                    type="date"
                                    value={paymentDate}
                                    onChange={(e) => setPaymentDate(e.target.value)}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Betaalmethode</Label>
                                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="BANK_TRANSFER">Bankoverschrijving</SelectItem>
                                      <SelectItem value="CASH">Contant</SelectItem>
                                      <SelectItem value="CHECK">Cheque</SelectItem>
                                      <SelectItem value="OTHER">Anders</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Betalingsreferentie</Label>
                                  <Input
                                    value={paymentReference}
                                    onChange={(e) => setPaymentReference(e.target.value)}
                                    placeholder="Bijv. transactienummer"
                                  />
                                </div>
                                <Button
                                  onClick={handleMarkPaid}
                                  disabled={paying}
                                  className="w-full"
                                >
                                  {paying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                  <Euro className="mr-2 h-4 w-4" />
                                  Markeer als betaald
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default ZZPInvoiceManagement;
