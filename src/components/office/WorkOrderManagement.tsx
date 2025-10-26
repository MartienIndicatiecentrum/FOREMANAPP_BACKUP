import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Euro, RefreshCw, Building2, Eye, Send, CheckCircle, XCircle, Clock, User, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { supabase } from '@/integrations/supabase/client';
import WorkOrderDetailDialog from '@/components/office/WorkOrderDetailDialog';
import { checkAutoNavigate } from '@/lib/workflow-navigator';
import { formatCurrency } from '@/lib/formatters';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';

interface WorkOrder {
  id: string;
  work_order_number: string;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'INVOICED';
  weekly_statement_id: string;
  project_id: string;
  client_id: string;
  total_amount: number;
  sent_at: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  created_at: string;
  weekly_statements: {
    week_number: number;
    year: number;
  };
  projects: {
    name: string;
    clients: {
      name: string;
    };
  };
}

const WorkOrderManagement = () => {
  const { toast } = useToast();
  const { userRoles } = useAuth();
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'INVOICED' | 'ALL'>('DRAFT');
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  useEffect(() => {
    fetchWorkOrders();
  }, [statusFilter]);

  const fetchWorkOrders = async () => {
    setLoading(true);
    setError(null);

    // Create query timeout to prevent hanging
    let timedOut = false;
    const queryTimeout = setTimeout(() => {
      console.warn('Work orders query timed out after 30 seconds');
      timedOut = true;
      setLoading(false);
      setError('Query time-out na 30 seconden. Probeer de pagina te vernieuwen of neem contact op met support.');
      toast({
        title: 'Query time-out',
        description: 'De opdrachtbonnen konden niet geladen worden binnen 30 seconden',
        variant: 'destructive',
      });
    }, 30000); // 30 second timeout

    try {
      console.log('Fetching work orders with status filter:', statusFilter);

      // Execute query with all relations
      let query = supabase
        .from('work_orders')
        .select(`
          id,
          work_order_number,
          status,
          weekly_statement_id,
          project_id,
          client_id,
          total_amount,
          sent_at,
          approved_at,
          rejected_at,
          created_at,
          weekly_statements!inner(
            week_number,
            year
          ),
          projects(
            name,
            clients(
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      // Apply status filter
      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      }

      const { data, error: queryError } = await query;

      // Clear timeout immediately after query completes
      clearTimeout(queryTimeout);

      // Don't process results if we already timed out
      if (timedOut) {
        console.warn('Query completed after timeout - ignoring results');
        return;
      }

      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      console.log('Query completed successfully:', { count: data?.length || 0 });

      // Data is already in the correct structure from the query
      console.log('Setting work orders state:', { count: data?.length || 0 });
      setWorkOrders(data || []);
    } catch (err: any) {
      clearTimeout(queryTimeout);

      // Don't show error if we already timed out
      if (timedOut) {
        return;
      }

      console.error('Error fetching work orders:', err);
      const errorMessage = err.message || 'Kon opdrachtbonnen niet laden';
      setError(errorMessage);

      toast({
        title: 'Fout bij laden',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      // Only update loading state if we haven't timed out
      if (!timedOut) {
        setLoading(false);
      }
    }
  };

  const sendWorkOrder = async (workOrderId: string) => {
    try {
      const now = new Date();

      // Generate new verification code with 7-day expiry
      const verificationCode = crypto.randomUUID();
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      const { error: updateError } = await supabase
        .from('work_orders')
        .update({
          status: 'SENT',
          sent_at: now.toISOString(),
          verification_code: verificationCode,
          verification_code_expires_at: expiresAt.toISOString(),
          verification_code_sent_at: now.toISOString(),
        })
        .eq('id', workOrderId);

      if (updateError) {
        throw new Error(updateError.message);
      }

      console.log('✅ Work order sent with verification code:', verificationCode);

      toast({
        title: 'Opdrachtbon verzonden',
        description: 'De opdrachtbon is succesvol verzonden naar de klant met een nieuwe verificatiecode.',
      });

      await fetchWorkOrders();

      // Trigger workflow navigation to client approval
      checkAutoNavigate('workorder_generated', 'office_workorders', navigate, undefined, userRoles);
    } catch (err: any) {
      console.error('Error sending work order:', err);
      toast({
        title: 'Fout bij verzenden',
        description: err.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (workOrder: WorkOrder) => {

    switch (workOrder.status) {
      case 'DRAFT':
        return <Badge className="bg-orange-500 text-white hover:bg-orange-600">Concept</Badge>;
      case 'SENT':
        return <Badge className="bg-blue-500 text-white hover:bg-blue-600">Verzonden</Badge>;
      case 'APPROVED':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Goedgekeurd</Badge>;
      case 'INVOICED':
        return <Badge className="bg-purple-600 text-white hover:bg-purple-700">Factuur Verzonden</Badge>;
      case 'REJECTED':
        return <Badge className="bg-red-500 text-white hover:bg-red-600">Afgewezen</Badge>;
      case 'EXPIRED':
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Verlopen</Badge>;
      default:
        return <Badge variant="secondary">{workOrder.status}</Badge>;
    }
  };


  const handleLoginToClientPortal = async () => {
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
        title: 'Ingelogd als klant',
        description: 'Je wordt doorgestuurd naar het klantportaal...',
      });

      // Navigate to client portal after short delay
      setTimeout(() => {
        navigate('/portal');
      }, 500);
    } catch (err: any) {
      console.error('Error logging into client portal:', err);
      toast({
        title: 'Fout bij inloggen',
        description: err.message || 'Kon niet inloggen op klantportaal',
        variant: 'destructive',
      });
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState message="Opdrachtbonnen laden..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        title="Fout bij laden opdrachtbonnen"
        message={error}
        onRetry={fetchWorkOrders}
      />
    );
  }

  // Empty state configuration
  const emptyStateConfig = {
    DRAFT: {
      title: 'Geen concept opdrachtbonnen',
      description: 'Er zijn momenteel geen opdrachtbonnen met status "Concept". Genereer opdrachtbonnen vanuit goedgekeurde afrekenstaten.',
    },
    SENT: {
      title: 'Geen verzonden opdrachtbonnen',
      description: 'Er zijn momenteel geen opdrachtbonnen verzonden naar klanten.',
    },
    APPROVED: {
      title: 'Geen goedgekeurde opdrachtbonnen',
      description: 'Er zijn momenteel geen opdrachtbonnen goedgekeurd door klanten.',
    },
    REJECTED: {
      title: 'Geen afgewezen opdrachtbonnen',
      description: 'Er zijn geen opdrachtbonnen afgewezen door klanten.',
    },
    ALL: {
      title: 'Geen opdrachtbonnen',
      description: 'Er zijn nog geen opdrachtbonnen aangemaakt. Genereer een opdrachtbon vanuit een goedgekeurde afrekenstaat.',
    },
  };

  // Always show tabs - show work orders
  return (
    <>
      <WorkOrderDetailDialog
        workOrderId={selectedWorkOrderId}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        onStatusChange={fetchWorkOrders}
      />

      <div className="space-y-4">
      {/* Status Filter Tabs - ALWAYS VISIBLE */}
      <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="DRAFT">Concept</TabsTrigger>
            <TabsTrigger value="SENT">Verzonden</TabsTrigger>
            <TabsTrigger value="APPROVED">Goedgekeurd</TabsTrigger>
            <TabsTrigger value="INVOICED">Factuur Verzonden</TabsTrigger>
            <TabsTrigger value="REJECTED">Afgewezen</TabsTrigger>
            <TabsTrigger value="ALL">Alle</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={handleLoginToClientPortal}
              className="bg-primary hover:bg-primary/90"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open Klantportaal
            </Button>
            <Button variant="outline" size="sm" onClick={fetchWorkOrders}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Vernieuwen
            </Button>
          </div>
        </div>

        <TabsContent value={statusFilter} className="mt-0">
          {/* Show empty state if no work orders */}
          {workOrders.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={emptyStateConfig[statusFilter].title}
              description={emptyStateConfig[statusFilter].description}
              action={{
                label: 'Vernieuwen',
                onClick: fetchWorkOrders,
              }}
            />
          ) : (
            <>
              {/* Header with counts */}
              <div className="mb-4">
                <p className="text-sm text-muted-foreground">
                  {workOrders.length} opdrachtbon{workOrders.length !== 1 ? 'nen' : ''}
                </p>
              </div>

              {/* Work order cards */}
              {workOrders.map((workOrder) => (
                <Card
                  key={workOrder.id}
                  className="hover:shadow-medium transition-shadow"
                >
                  <CardContent className="p-4">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span className="font-semibold">{workOrder.work_order_number}</span>
                          <span className="text-sm text-muted-foreground">
                            • Week {workOrder.weekly_statements.week_number} - {workOrder.weekly_statements.year}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                          <User className="h-3 w-3" aria-hidden="true" />
                          <span>{workOrder.projects?.clients?.name || 'Onbekend'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                          <Building2 className="h-3 w-3" aria-hidden="true" />
                          <span>{workOrder.projects?.name || 'Onbekend'}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(workOrder)}
                      </div>
                    </div>

                    {/* Total Amount */}
                    <div className="pt-3 border-t">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold">
                          <Euro className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>Totaal bedrag</span>
                        </div>
                        <div className="text-lg font-bold text-primary">
                          {formatCurrency(workOrder.total_amount)}
                        </div>
                      </div>
                    </div>

                    {/* Status-specific info */}
                    {workOrder.status === 'APPROVED' && workOrder.approved_at && (
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex items-center gap-2 text-sm text-green-600">
                          <CheckCircle className="h-4 w-4" aria-hidden="true" />
                          <span>
                            Goedgekeurd op {format(new Date(workOrder.approved_at), 'd MMM yyyy HH:mm', { locale: nl })}
                          </span>
                        </div>
                      </div>
                    )}

                    {workOrder.status === 'REJECTED' && workOrder.rejected_at && (
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex items-center gap-2 text-sm text-red-600">
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>
                            Afgewezen op {format(new Date(workOrder.rejected_at), 'd MMM yyyy HH:mm', { locale: nl })}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-4 pt-3 border-t flex items-center justify-end gap-2">
                      {workOrder.status === 'DRAFT' && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => sendWorkOrder(workOrder.id)}
                        >
                          <Send className="h-4 w-4 mr-1" aria-hidden="true" />
                          Verzenden naar klant
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedWorkOrderId(workOrder.id);
                          setDetailDialogOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                        Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </>
  );
};

export default WorkOrderManagement;
