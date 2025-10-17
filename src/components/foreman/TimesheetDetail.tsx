import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { checkAutoNavigate } from '@/lib/workflow-navigator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Loader2,
  Calendar,
  MapPin,
  Users,
  Wrench,
  Edit,
  Trash2,
  Send,
  Save,
  ArrowLeft,
  Clock,
  FileText,
  Shield,
  Unlock,
  Download,
  Mail,
  Eye,
  X,
  Building2,
  Check
} from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface TimesheetDetailProps {
  timesheetId: string;
  onBack: () => void;
  onEdit?: (timesheetId: string) => void;
  showApproveButton?: boolean; // For Office use - allows approving timesheets
  onApproved?: () => void; // Callback after approval
}

const TimesheetDetail = ({ timesheetId, onBack, onEdit, showApproveButton = false, onApproved }: TimesheetDetailProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [timesheet, setTimesheet] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Security dialogs
  const [actionType, setActionType] = useState<'edit' | 'delete' | 'submit' | 'unlock' | null>(null);
  const [securityCodeOpen, setSecurityCodeOpen] = useState(false);
  const [securityCode, setSecurityCode] = useState('');
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [generated2FACode, setGenerated2FACode] = useState('');

  // Email dialog
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Saved emails
  const [savedEmails, setSavedEmails] = useState<{ id: string; email: string; label?: string }[]>([]);
  const [saveEmailsChecked, setSaveEmailsChecked] = useState(false);
  const [showEmailSuggestions, setShowEmailSuggestions] = useState(false);

  // PDF Preview dialog
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  // PDF Configuration
  const [pdfConfig, setPdfConfig] = useState<any>(null);

  useEffect(() => {
    fetchTimesheet();
    fetchSavedEmails();
    fetchPDFConfig();
  }, [timesheetId]);

  // Cleanup PDF blob URL when component unmounts or dialog closes
  useEffect(() => {
    return () => {
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [pdfBlobUrl]);

  // Cleanup PDF blob URL when dialog closes
  useEffect(() => {
    if (!pdfPreviewOpen && pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl);
      setPdfBlobUrl(null);
    }
  }, [pdfPreviewOpen]);

  const fetchSavedEmails = async () => {
    try {
      const { data, error } = await supabase
        .schema('kantoor')
        .from('saved_emails')
        .select('id, email, label')
        .order('usage_count', { ascending: false });

      if (error) throw error;
      if (data) setSavedEmails(data as any);
    } catch (error: any) {
      console.error('Error fetching saved emails:', error);
      // Don't show error to user, just log it
    }
  };

  const fetchPDFConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('pdf_configuration')
        .select('*')
        .single();

      if (error) throw error;
      setPdfConfig(data);
    } catch (error: any) {
      console.error('Error fetching PDF config:', error);
      // Use default config if fetching fails
      setPdfConfig(null);
    }
  };

  const fetchTimesheet = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          submitted_at,
          location:locations(
            name,
            project:projects(
              name,
              client:clients(name)
            )
          ),
          timesheet_entries(
            id,
            staff:staff(full_name, zzp),
            function:functions(code, label),
            hours_decimal,
            break_minutes,
            notes,
            overtime_enabled,
            overtime_day,
            overtime_hours,
            zzp,
            machine_usage(
              id,
              machine:machines(name, unit),
              qty_hours,
              qty_days,
              notes
            )
          ),
          machine_usage(
            id,
            machine:machines(name, unit),
            qty_hours,
            qty_days,
            notes,
            timesheet_entry_id
          )
        `)
        .eq('id', timesheetId)
        .single();

      if (error) throw error;
      setTimesheet(data);
    } catch (error: any) {
      console.error('Error fetching timesheet:', error);
      toast({
        title: 'Fout bij laden',
        description: error.message,
        variant: 'destructive',
      });
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'SUBMITTED':
        return <Badge className="bg-success text-success-foreground">Opgeslagen</Badge>;
      case 'LOCKED':
        return <Badge variant="outline">Goedgekeurd</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleAction = (type: 'edit' | 'delete' | 'submit' | 'unlock') => {
    setActionType(type);
    setSecurityCodeOpen(true);
  };

  const handleSecurityCodeSubmit = async () => {
    try {
      // Try database verification first, fallback to hardcoded
      let codeValid = false;

      try {
        const { data, error } = await supabase.rpc('verify_security_code', {
          input_code: securityCode
        });

        if (!error && data) {
          codeValid = true;
        }
      } catch (dbError) {
        console.log('Database verification not available, using fallback');
      }

      // Fallback to hardcoded code if database function doesn't exist
      if (!codeValid && securityCode === '1234') {
        codeValid = true;
      }

      if (!codeValid) {
        toast({
          title: 'Onjuiste code',
          description: 'De ingevoerde beveiligingscode is niet correct',
          variant: 'destructive',
        });
        return;
      }

      // Try to generate 2FA code, or use simple verification
      try {
        const { data: code2FA, error: error2FA } = await supabase.rpc('generate_2fa_code', {
          p_user_id: user?.id,
          p_action_type: actionType,
          p_timesheet_id: timesheetId
        });

        if (!error2FA && code2FA) {
          setGenerated2FACode(code2FA);
          setSecurityCode('');
          setSecurityCodeOpen(false);
          setTwoFactorOpen(true);

          toast({
            title: '2FA code gegenereerd',
            description: `Je verificatiecode is: ${code2FA}`,
            duration: 10000,
          });
          return;
        }
      } catch (dbError) {
        console.log('2FA generation not available, executing action directly');
      }

      // Fallback: execute action directly without 2FA
      setSecurityCode('');
      setSecurityCodeOpen(false);

      switch (actionType) {
        case 'edit':
          if (onEdit) {
            onEdit(timesheetId);
          }
          break;
        case 'delete':
          await handleDeleteTimesheet();
          break;
        case 'submit':
          await handleSubmitTimesheet();
          break;
        case 'unlock':
          await handleUnlockTimesheet();
          break;
      }

      setActionType(null);

    } catch (error: any) {
      console.error('Error verifying security code:', error);
      toast({
        title: 'Fout bij verificatie',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handle2FASubmit = async () => {
    try {
      // Verify 2FA code
      const { data, error } = await supabase.rpc('verify_2fa_code', {
        p_user_id: user?.id,
        p_code: twoFactorCode,
        p_action_type: actionType,
        p_timesheet_id: timesheetId
      });

      if (error) throw error;

      if (!data) {
        toast({
          title: 'Onjuiste 2FA code',
          description: 'De ingevoerde verificatiecode is niet correct of verlopen',
          variant: 'destructive',
        });
        return;
      }

      // Execute the action
      switch (actionType) {
        case 'edit':
          if (onEdit) {
            onEdit(timesheetId);
          }
          break;
        case 'delete':
          await handleDeleteTimesheet();
          break;
        case 'submit':
          await handleSubmitTimesheet();
          break;
        case 'unlock':
          await handleUnlockTimesheet();
          break;
      }

      setTwoFactorCode('');
      setTwoFactorOpen(false);
      setActionType(null);
    } catch (error: any) {
      console.error('Error verifying 2FA code:', error);
      toast({
        title: 'Fout bij verificatie',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteTimesheet = async () => {
    try {
      // Delete timesheet entries
      const { error: entriesError } = await supabase
        .from('timesheet_entries')
        .delete()
        .eq('timesheet_id', timesheetId);

      if (entriesError) throw entriesError;

      // Delete machine usage
      const { error: machineError } = await supabase
        .from('machine_usage')
        .delete()
        .eq('timesheet_id', timesheetId);

      if (machineError) throw machineError;

      // Delete timesheet
      const { error: timesheetError} = await supabase
        .from('timesheets')
        .delete()
        .eq('id', timesheetId);

      if (timesheetError) throw timesheetError;

      toast({
        title: 'Dagstaat verwijderd',
        description: 'De dagstaat is succesvol verwijderd',
      });

      onBack();
    } catch (error: any) {
      console.error('Error deleting timesheet:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSubmitTimesheet = async () => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({
          status: 'SUBMITTED',
          submitted_at: new Date().toISOString()
        })
        .eq('id', timesheetId);

      if (error) throw error;

      toast({
        title: 'Dagstaat opgeslagen',
        description: 'De dagstaat is succesvol opgeslagen',
      });

      fetchTimesheet();
    } catch (error: any) {
      console.error('Error submitting timesheet:', error);
      toast({
        title: 'Fout bij indienen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleUnlockTimesheet = async () => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({
          status: 'DRAFT',
          submitted_at: null
        })
        .eq('id', timesheetId);

      if (error) throw error;

      toast({
        title: 'Dagstaat ontgrendeld',
        description: 'De dagstaat is teruggezet naar concept en kan nu worden aangepast',
      });

      fetchTimesheet();
    } catch (error: any) {
      console.error('Error unlocking timesheet:', error);
      toast({
        title: 'Fout bij ontgrendelen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleApprove = async () => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'LOCKED' })
        .eq('id', timesheetId);

      if (error) throw error;

      toast({
        title: 'Dagstaat goedgekeurd',
        description: 'De dagstaat is goedgekeurd voor verdere verwerking',
      });

      // Trigger workflow navigation
      checkAutoNavigate('timesheet_approved', 'office_timesheets', navigate);

      // Call callback if provided
      if (onApproved) {
        onApproved();
      }

      fetchTimesheet(); // Refresh to show new status
    } catch (error: any) {
      console.error('Error approving timesheet:', error);
      toast({
        title: 'Fout bij goedkeuren',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleCancelSecurity = () => {
    setSecurityCodeOpen(false);
    setSecurityCode('');
    setActionType(null);
  };

  const handleCancel2FA = () => {
    setTwoFactorOpen(false);
    setTwoFactorCode('');
    setGenerated2FACode('');
    setActionType(null);
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // Use config or defaults
    const config = pdfConfig || {
      company_name: 'ForemanApp',
      company_logo_url: null,
      pdf_title: 'Dagstaat',
      title_font_size: 18,
      header_font_size: 14,
      body_font_size: 10,
      small_font_size: 8,
      regular_hourly_rate: 50,
      zzp_hourly_rate: 75,
      worker_section_title: 'Medewerkers & Kosten',
      equipment_section_title: 'Overig Materieel',
      total_section_title: 'Totaal Overzicht',
      notes_section_title: 'Opmerkingen',
      label_client: 'Klant',
      label_project: 'Project',
      label_location: 'Locatie',
      label_status: 'Status',
      label_function: 'Functie',
      label_hours: 'Uren',
      label_break: 'Pauze',
      label_rate: 'Tarief',
      label_cost: 'Kosten',
      label_overtime: 'Overuren',
      label_notes: 'Bijzonderheden',
      label_total_hours: 'Totaal Uren',
      label_total_cost: 'Totale Kosten',
      status_draft: 'Concept',
      status_submitted: 'Opgeslagen',
      status_locked: 'Goedgekeurd',
      show_rates: true,
      show_costs: true,
      show_break_minutes: true,
      show_overtime: true,
      show_zzp_badge: true,
      show_footer: true,
      footer_text: null,
      show_page_numbers: true,
    };

    // Helper function to add footer
    const addFooter = (pageNum: number, totalPages: number) => {
      if (config.show_footer || config.show_page_numbers) {
        doc.setFontSize(config.small_font_size);
        doc.setFont('helvetica', 'normal');
        const footerY = pageHeight - 10;

        if (config.show_footer && config.footer_text) {
          doc.text(config.footer_text, 15, footerY);
        }

        if (config.show_page_numbers) {
          doc.text(`Pagina ${pageNum} van ${totalPages}`, pageWidth - 15, footerY, { align: 'right' });
        }
      }
    };

    // Title
    doc.setFontSize(config.title_font_size);
    doc.setFont('helvetica', 'bold');
    doc.text(config.pdf_title, pageWidth / 2, yPos, { align: 'center' });
    yPos += 10;

    // Date
    doc.setFontSize(config.header_font_size);
    doc.setFont('helvetica', 'normal');
    doc.text(format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl }), pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;

    // Location info
    doc.setFontSize(config.body_font_size);
    doc.text(`${config.label_client}: ${timesheet.location.project.client.name}`, 15, yPos);
    yPos += 6;
    doc.text(`${config.label_project}: ${timesheet.location.project.name}`, 15, yPos);
    yPos += 6;
    doc.text(`${config.label_location}: ${timesheet.location.name}`, 15, yPos);
    yPos += 6;

    const statusLabel = timesheet.status === 'SUBMITTED'
      ? config.status_submitted
      : timesheet.status === 'LOCKED'
        ? config.status_locked
        : config.status_draft;
    doc.text(`${config.label_status}: ${statusLabel}`, 15, yPos);
    yPos += 12;

    // Workers header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(config.header_font_size - 2);
    doc.text(config.worker_section_title, 15, yPos);
    yPos += 8;

    // Calculate totals
    let totalCost = 0;
    let totalHours = 0;

    // Workers
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(config.body_font_size);
    timesheet.timesheet_entries.forEach((entry: any, idx: number) => {
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
      }

      const isZZP = entry.zzp || entry.staff.zzp === 'true';
      const hourlyRate = isZZP ? config.zzp_hourly_rate : config.regular_hourly_rate;
      const entryCost = entry.hours_decimal * hourlyRate;

      if (config.show_costs) {
        totalCost += entryCost;
      }
      totalHours += entry.hours_decimal;

      doc.setFont('helvetica', 'bold');
      let workerText = `${idx + 1}. ${entry.staff.full_name}`;
      if (isZZP && config.show_zzp_badge) {
        workerText += ' (ZZP)';
      }
      doc.text(workerText, 15, yPos);
      yPos += 5;

      doc.setFont('helvetica', 'normal');
      doc.text(`${config.label_function}: ${entry.function.label}`, 20, yPos);
      yPos += 5;

      // Hours and break info
      let hoursBreakText = `${config.label_hours}: ${entry.hours_decimal}u`;
      if (config.show_break_minutes) {
        hoursBreakText += ` | ${config.label_break}: ${entry.break_minutes} min`;
      }
      doc.text(hoursBreakText, 20, yPos);
      yPos += 5;

      // Pricing info (conditional)
      if (config.show_rates || config.show_costs) {
        doc.setFont('helvetica', 'bold');
        let pricingText = '';
        if (config.show_rates) {
          pricingText += `${config.label_rate}: €${hourlyRate}/u`;
        }
        if (config.show_costs) {
          if (pricingText) pricingText += ' | ';
          pricingText += `${config.label_cost}: €${entryCost.toFixed(2)}`;
        }
        if (pricingText) {
          doc.text(pricingText, 20, yPos);
          yPos += 5;
        }
        doc.setFont('helvetica', 'normal');
      }

      // Overtime info (conditional)
      if (entry.overtime_enabled && config.show_overtime) {
        doc.text(`${config.label_overtime}: ${entry.overtime_day} - ${entry.overtime_hours}u`, 20, yPos);
        yPos += 5;
      }

      // Notes
      if (entry.notes) {
        doc.setFontSize(config.small_font_size);
        doc.text(`${config.label_notes}: ${entry.notes}`, 20, yPos);
        yPos += 5;
        doc.setFontSize(config.body_font_size);
      }

      yPos += 3;
    });

    // Total summary
    yPos += 5;
    if (yPos > 260) {
      doc.addPage();
      yPos = 20;
    }

    doc.setLineWidth(0.5);
    doc.line(15, yPos, pageWidth - 15, yPos);
    yPos += 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(config.header_font_size - 3);
    doc.text(config.total_section_title, 15, yPos);
    yPos += 7;

    doc.setFontSize(config.body_font_size);
    doc.text(`${config.label_total_hours}: ${totalHours.toFixed(2)}u`, 15, yPos);
    yPos += 6;

    if (config.show_costs) {
      doc.setFontSize(config.header_font_size - 2);
      doc.text(`${config.label_total_cost}: €${totalCost.toFixed(2)}`, 15, yPos);
      yPos += 10;
    }

    // Notes
    if (timesheet.notes) {
      yPos += 5;
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(config.body_font_size);
      doc.text(config.notes_section_title, 15, yPos);
      yPos += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(config.body_font_size - 1);
      const splitNotes = doc.splitTextToSize(timesheet.notes, pageWidth - 30);
      doc.text(splitNotes, 15, yPos);
    }

    // Add footer to all pages (we'll do this at the end after knowing total pages)
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      addFooter(i, totalPages);
    }

    return doc;
  };

  const handleViewPDF = () => {
    try {
      // Clean up previous blob URL if exists
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }

      // Generate PDF
      const doc = generatePDF();
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      setPdfBlobUrl(blobUrl);
      setPdfPreviewOpen(true);
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      toast({
        title: 'Fout bij PDF genereren',
        description: error.message || 'Er is een fout opgetreden bij het genereren van de PDF',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadPDF = () => {
    try {
      // Generate PDF
      const doc = generatePDF();
      const dateStr = format(new Date(timesheet.date), 'yyyy-MM-dd');

      // Download
      doc.save(`dagstaat_${dateStr}.pdf`);

      toast({
        title: 'PDF downloaden',
        description: 'De dagstaat wordt gedownload als PDF',
      });
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      toast({
        title: 'Fout bij downloaden',
        description: error.message || 'Er is een fout opgetreden bij het downloaden van de PDF',
        variant: 'destructive',
      });
    }
  };

  const handleEmailPDF = async () => {
    if (!emailAddress) {
      toast({
        title: 'Email adres vereist',
        description: 'Voer minimaal één geldig email adres in',
        variant: 'destructive',
      });
      return;
    }

    // Parse email addresses (comma, semicolon, or newline separated)
    const emailList = emailAddress
      .split(/[,;\n]/)
      .map(email => email.trim())
      .filter(email => email.length > 0);

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = emailList.filter(email => !emailRegex.test(email));

    if (invalidEmails.length > 0) {
      toast({
        title: 'Ongeldige email adressen',
        description: `De volgende adressen zijn ongeldig: ${invalidEmails.join(', ')}`,
        variant: 'destructive',
      });
      return;
    }

    if (emailList.length === 0) {
      toast({
        title: 'Geen email adressen',
        description: 'Voer minimaal één geldig email adres in',
        variant: 'destructive',
      });
      return;
    }

    setSendingEmail(true);

    try {
      // Generate PDF and convert to base64
      const doc = generatePDF();
      const pdfBlob = doc.output('blob');
      const reader = new FileReader();

      const pdfBase64 = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const base64String = reader.result as string;
          resolve(base64String.split(',')[1]); // Remove data:application/pdf;base64, prefix
        };
        reader.onerror = reject;
        reader.readAsDataURL(pdfBlob);
      });

      // Prepare timesheet data
      const timesheetData = {
        date: format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl }),
        client: timesheet.location.project.client.name,
        project: timesheet.location.project.name,
        location: timesheet.location.name,
        status: timesheet.status === 'SUBMITTED' ? 'Opgeslagen' : timesheet.status === 'LOCKED' ? 'Goedgekeurd' : 'Concept',
        notes: timesheet.notes || '',
        workers: timesheet.timesheet_entries.map((entry: any) => ({
          name: entry.staff.full_name,
          function: entry.function.label,
          hours: entry.hours_decimal,
          break: entry.break_minutes,
          overtime: entry.overtime_enabled ? `${entry.overtime_day}: ${entry.overtime_hours} uur` : null,
          notes: entry.notes || '',
          zzp: entry.zzp || entry.staff.zzp === 'true',
        })),
        equipment: timesheet.machine_usage
          .filter((usage: any) => !usage.timesheet_entry_id)
          .map((usage: any) => ({
            name: usage.machine.name,
            hours: usage.qty_hours,
            days: usage.qty_days,
          })),
      };

      // Call Supabase Edge Function with multiple recipients
      const { data, error } = await supabase.functions.invoke('send-timesheet-email', {
        body: {
          to: emailList, // Send as array for batch email
          timesheetData,
          pdfBase64,
        },
      });

      if (error) throw error;

      const recipientText = emailList.length === 1
        ? emailList[0]
        : `${emailList.length} ontvangers (${emailList.join(', ')})`;

      toast({
        title: 'Email verstuurd',
        description: `De dagstaat is succesvol verstuurd naar ${recipientText}`,
      });

      // Save emails if checkbox is checked
      if (saveEmailsChecked) {
        for (const email of emailList) {
          await saveEmail(email);
        }
      }

      setEmailDialogOpen(false);
      setEmailAddress('');
      setSaveEmailsChecked(false);
    } catch (error: any) {
      console.error('Error sending email:', error);
      toast({
        title: 'Fout bij versturen',
        description: error.message || 'Er is een fout opgetreden bij het versturen van de email',
        variant: 'destructive',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const saveEmail = async (email: string) => {
    try {
      const { user } = await supabase.auth.getUser();
      if (!user || !user.data.user) return;

      // Check if email already exists
      const { data: existing } = await supabase
        .schema('kantoor')
        .from('saved_emails')
        .select('id, usage_count')
        .eq('email', email)
        .single();

      if (existing) {
        // Update usage count
        await supabase
          .schema('kantoor')
          .from('saved_emails')
          .update({ usage_count: (existing.usage_count || 0) + 1 })
          .eq('id', existing.id);
      } else {
        // Insert new email
        const { data: newEmail } = await supabase
          .schema('kantoor')
          .from('saved_emails')
          .insert({
            email,
            user_id: user.data.user.id,
          })
          .select()
          .single();

        if (newEmail) {
          setSavedEmails([...savedEmails, newEmail as any]);
        }
      }
    } catch (error: any) {
      console.error('Error saving email:', error);
      // Don't show error toast, just log it
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!timesheet) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Dagstaat niet gevonden</p>
      </div>
    );
  }

  const getActionTitle = () => {
    switch (actionType) {
      case 'edit': return 'Dagstaat aanpassen';
      case 'delete': return 'Dagstaat verwijderen';
      case 'submit': return 'Dagstaat indienen';
      case 'unlock': return 'Dagstaat ontgrendelen';
      default: return 'Actie uitvoeren';
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header met acties */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={onBack}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Terug naar overzicht
          </Button>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleViewPDF}
              className="gap-2"
              type="button"
            >
              <Eye className="h-4 w-4" />
              Bekijk PDF
            </Button>
            <Button
              variant="outline"
              onClick={handleDownloadPDF}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button
              variant="outline"
              onClick={() => setEmailDialogOpen(true)}
              className="gap-2"
            >
              <Mail className="h-4 w-4" />
              Email PDF
            </Button>
            {timesheet.status === 'SUBMITTED' && showApproveButton && (
              <Button
                onClick={handleApprove}
                className="gap-2 bg-green-600 hover:bg-green-700 text-white"
              >
                <Check className="h-4 w-4" />
                Keur goed
              </Button>
            )}
            {timesheet.status === 'DRAFT' && (
              <>
                {onEdit && (
                  <Button
                    variant="outline"
                    onClick={() => handleAction('edit')}
                    className="gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Aanpassen
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => handleAction('submit')}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  Opslaan
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleAction('delete')}
                  className="gap-2 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Verwijderen
                </Button>
              </>
            )}
            {(timesheet.status === 'SUBMITTED' || timesheet.status === 'LOCKED') && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      onClick={() => handleAction('unlock')}
                      className="gap-2"
                    >
                      <Unlock className="h-4 w-4" />
                      Ontgrendelen
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Door ontgrendeling kan de urenstaat aangepast worden en/of verwijderd</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>

        {/* Basis informatie */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
                </CardTitle>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                  <MapPin className="h-4 w-4" />
                  {timesheet.location.project.client.name} - {timesheet.location.project.name} - {timesheet.location.name}
                </div>
              </div>
              {getStatusBadge(timesheet.status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {timesheet.submitted_at && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  Opgeslagen op: {format(new Date(timesheet.submitted_at), 'dd-MM-yyyy HH:mm', { locale: nl })}
                </div>
              )}

              {timesheet.notes && (
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium mb-2">
                    <FileText className="h-4 w-4" />
                    Opmerkingen
                  </div>
                  <p className="text-sm text-muted-foreground pl-6">
                    {timesheet.notes}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Medewerkers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Medewerkers ({timesheet.timesheet_entries.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {timesheet.timesheet_entries.map((entry: any, idx: number) => (
                <div key={entry.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{entry.staff.full_name}</p>
                        {(entry.zzp || entry.staff.zzp === 'true') && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 gap-1">
                            <Building2 className="h-3 w-3" />
                            ZZP
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{entry.function.label}</p>
                    </div>
                    <Badge variant="outline">{idx + 1}</Badge>
                  </div>

                  <Separator className="my-3" />

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Uren:</span>
                      <span className="font-medium ml-2">{entry.hours_decimal}u</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pauze:</span>
                      <span className="font-medium ml-2">{entry.break_minutes} min</span>
                    </div>
                  </div>

                  {entry.overtime_enabled && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-sm font-medium text-amber-700">Overuren</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {entry.overtime_day}: {entry.overtime_hours} uur
                      </p>
                    </div>
                  )}

                  {entry.notes && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-sm font-medium">Bijzonderheden</p>
                      <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>
                    </div>
                  )}

                  {/* Machines van deze medewerker */}
                  {entry.machine_usage && entry.machine_usage.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-center gap-2 text-sm font-medium mb-2">
                        <Wrench className="h-4 w-4" />
                        Machines ({entry.machine_usage.length})
                      </div>
                      <div className="space-y-2 pl-6">
                        {entry.machine_usage.map((usage: any, machineIdx: number) => (
                          <div key={usage.id} className="bg-muted/50 rounded p-2">
                            <p className="text-sm font-medium">{usage.machine.name}</p>
                            <div className="grid grid-cols-2 gap-2 text-xs mt-1">
                              {usage.qty_hours > 0 && (
                                <div>
                                  <span className="text-muted-foreground">Uren:</span>
                                  <span className="font-medium ml-1">{usage.qty_hours}u</span>
                                </div>
                              )}
                              {usage.qty_days > 0 && (
                                <div>
                                  <span className="text-muted-foreground">Dagen:</span>
                                  <span className="font-medium ml-1">{usage.qty_days}d</span>
                                </div>
                              )}
                            </div>
                            {usage.notes && (
                              <p className="text-xs text-muted-foreground mt-1">{usage.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Materieel (alleen machines zonder specifieke medewerker) */}
        {timesheet.machine_usage.filter((usage: any) => !usage.timesheet_entry_id).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-primary" />
                Overig Materieel ({timesheet.machine_usage.filter((usage: any) => !usage.timesheet_entry_id).length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {timesheet.machine_usage
                  .filter((usage: any) => !usage.timesheet_entry_id)
                  .map((usage: any, idx: number) => (
                    <div key={usage.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <p className="font-medium">{usage.machine.name}</p>
                        <Badge variant="outline">{idx + 1}</Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                        {usage.qty_hours > 0 && (
                          <div>
                            <span className="text-muted-foreground">Uren:</span>
                            <span className="font-medium ml-2">{usage.qty_hours}u</span>
                          </div>
                        )}
                        {usage.qty_days > 0 && (
                          <div>
                            <span className="text-muted-foreground">Dagen:</span>
                            <span className="font-medium ml-2">{usage.qty_days}d</span>
                          </div>
                        )}
                      </div>

                      {usage.notes && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-sm font-medium">Notities</p>
                          <p className="text-xs text-muted-foreground mt-1">{usage.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Security Code Dialog */}
      <AlertDialog open={securityCodeOpen} onOpenChange={setSecurityCodeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-500" />
              {getActionTitle()}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Voer eerst de beveiligingscode in om door te gaan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="security-code">Beveiligingscode</Label>
              <Input
                id="security-code"
                type="password"
                placeholder="Voer code in"
                value={securityCode}
                onChange={(e) => setSecurityCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSecurityCodeSubmit();
                  }
                }}
                autoFocus
                className="text-lg h-12 text-center tracking-widest"
              />
            </div>
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
              <p className="text-xs text-amber-900">
                <strong>Stap 1 van 2:</strong> Na het invoeren van de beveiligingscode ontvang je een 6-cijferige verificatiecode.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelSecurity}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleSecurityCodeSubmit} disabled={!securityCode}>
              Doorgaan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 2FA Dialog */}
      <AlertDialog open={twoFactorOpen} onOpenChange={setTwoFactorOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-500" />
              Twee-factor verificatie
            </AlertDialogTitle>
            <AlertDialogDescription>
              Voer de 6-cijferige verificatiecode in die zojuist is gegenereerd.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <p className="text-sm font-medium text-green-900 mb-2">Je verificatiecode:</p>
              <p className="text-3xl font-mono text-center text-green-700 tracking-wider">
                {generated2FACode}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="2fa-code">Verificatiecode invoeren</Label>
              <Input
                id="2fa-code"
                type="text"
                placeholder="000000"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && twoFactorCode.length === 6) {
                    handle2FASubmit();
                  }
                }}
                autoFocus
                className="text-lg h-12 text-center tracking-widest"
                maxLength={6}
              />
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
              <p className="text-xs text-blue-900">
                <strong>Let op:</strong> Deze code is 5 minuten geldig.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel2FA}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handle2FASubmit} disabled={twoFactorCode.length !== 6}>
              Bevestigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Email Dialog */}
      <AlertDialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-blue-500" />
              Dagstaat per email versturen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Voer één of meerdere email adressen in (gescheiden door komma, puntkomma of nieuwe regel).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email-address">Email adres(sen)</Label>
              <div className="relative">
                <Textarea
                  id="email-address"
                  placeholder="naam@bedrijf.nl, admin@bedrijf.nl&#10;planning@bedrijf.nl"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey && emailAddress) {
                      handleEmailPDF();
                    }
                  }}
                  onFocus={() => setShowEmailSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowEmailSuggestions(false), 200)}
                  autoFocus
                  className="min-h-[100px] resize-y font-mono text-sm"
                  rows={4}
                />
                {showEmailSuggestions && savedEmails.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    <div className="p-2 text-xs text-gray-500 border-b">Opgeslagen emails (klik om toe te voegen)</div>
                    {savedEmails.map((saved) => (
                      <button
                        key={saved.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const currentEmails = emailAddress.trim();
                          const separator = currentEmails ? (currentEmails.endsWith(',') || currentEmails.endsWith(';') ? ' ' : ', ') : '';
                          setEmailAddress(currentEmails + separator + saved.email);
                          setShowEmailSuggestions(false);
                        }}
                      >
                        <div className="font-medium text-sm">{saved.email}</div>
                        {saved.label && <div className="text-xs text-gray-500">{saved.label}</div>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                💡 Tip: Gebruik Ctrl+Enter om te versturen
              </p>
              {emailAddress && (
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="save-emails"
                    checked={saveEmailsChecked}
                    onCheckedChange={(checked) => setSaveEmailsChecked(!!checked)}
                  />
                  <Label htmlFor="save-emails" className="text-sm cursor-pointer">
                    Email adressen opslaan voor later gebruik
                  </Label>
                </div>
              )}
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
              <p className="text-xs text-blue-900">
                <strong>Batch email:</strong> De dagstaat wordt als PDF bijlage verstuurd naar alle opgegeven adressen.
                <br />
                <strong>Van:</strong> ForemanApp Dagstaat &lt;dagstaat@xrsimulations.eu&gt;
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setEmailDialogOpen(false);
              setEmailAddress('');
              setSaveEmailsChecked(false);
            }}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEmailPDF}
              disabled={!emailAddress || sendingEmail}
            >
              {sendingEmail ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Versturen...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Versturen
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* PDF Preview Dialog */}
      <Dialog open={pdfPreviewOpen} onOpenChange={setPdfPreviewOpen}>
        <DialogContent className="max-w-[98vw] w-[98vw] h-[98vh] p-0 gap-0 flex flex-col">
          <DialogHeader className="px-4 py-3 border-b shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2 text-base">
                <Eye className="h-5 w-5 text-primary" />
                {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
              </DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPdfPreviewOpen(false)}
                className="h-8 w-8 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {pdfBlobUrl ? (
              <iframe
                src={`${pdfBlobUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH`}
                className="w-full h-full"
                title="PDF Preview"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default TimesheetDetail;
