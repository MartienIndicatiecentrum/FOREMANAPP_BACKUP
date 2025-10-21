import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Euro, RefreshCw, Building2, Eye, CheckCircle, XCircle, Loader2, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
  invoice_sent_at?: string | null;
  invoice_sent_to_email?: string | null;
  invoice_number?: string | null;
  created_at: string;
  weekly_statement: {
    week_number: number;
    year: number;
    week_start: string;
    week_end: string;
    project: {
      name: string;
    };
  };
}

interface WorkOrderListProps {
  onSelectWorkOrder?: (workOrderId: string) => void;
  initialFilter?: 'SENT' | 'APPROVED' | 'REJECTED' | 'INVOICED' | 'ALL';
}

const WorkOrderList = ({ onSelectWorkOrder, initialFilter = 'SENT' }: WorkOrderListProps) => {
  const { toast } = useToast();
  const { clientAccess, hasAccessToClient } = useAuth();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'SENT' | 'APPROVED' | 'REJECTED' | 'INVOICED' | 'ALL'>(initialFilter);

  // Keep internal filter in sync with parent-provided initialFilter
  useEffect(() => {
    setStatusFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    fetchWorkOrders();
  }, [statusFilter, clientAccess]);

  const fetchWorkOrders = async () => {
    setLoading(true);
    setError(null);

    // Add timeout mechanism (10 seconds)
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      setLoading(false);
      toast({
        title: 'Time-out',
        description: 'Het laden van opdrachtbonnen duurt te lang. Probeer het later opnieuw.',
        variant: 'destructive',
      });
      console.warn('WorkOrderList: fetchWorkOrders timed out after 10 seconds');
    }, 10000); // 10 second timeout

    try {
      console.log('[WorkOrderList] Step 1: Get accessible client IDs');
      console.log('[WorkOrderList] clientAccess data:', clientAccess);
      // Get client IDs that this user has access to
      const accessibleClientIds = clientAccess.map(access => access.client_id);
      console.log('[WorkOrderList] accessibleClientIds:', accessibleClientIds);

      if (accessibleClientIds.length === 0) {
        console.log('[WorkOrderList] No accessible clients found');
        console.log('[WorkOrderList] This might be why the button shows no results');
        clearTimeout(timeoutId);
        setWorkOrders([]);
        setLoading(false);
        return;
      }

      console.log(`[WorkOrderList] Step 2: Building query for ${accessibleClientIds.length} clients with filter: ${statusFilter}`);
      let query = supabase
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
            projects!inner(
              name
            )
          )
        `)
        .in('client_id', accessibleClientIds);

      // Apply status filter
      console.log('[WorkOrderList] Step 3: Applying status filter');
      if (statusFilter === 'SENT') {
        query = query.eq('status', 'SENT');
      } else if (statusFilter === 'APPROVED') {
        query = query.eq('status', 'APPROVED');
      } else if (statusFilter === 'REJECTED') {
        query = query.in('status', ['REJECTED', 'EXPIRED']);
      } else if (statusFilter === 'INVOICED') {
        query = query.eq('status', 'INVOICED');
      }
      // For 'ALL', show all statuses except DRAFT (DRAFT is internal only)
      else {
        query = query.neq('status', 'DRAFT');
      }

      console.log('[WorkOrderList] Step 4: Executing database query');
      const { data, error: queryError } = await query
        .order('sent_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

      // Check if timed out
      if (timedOut) {
        console.warn('[WorkOrderList] Query completed after timeout, ignoring results');
        return;
      }

      // Clear timeout if query completes in time
      clearTimeout(timeoutId);

      if (queryError) {
        console.error('[WorkOrderList] Step 5: Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      console.log(`[WorkOrderList] Step 5: Query successful, processing ${data?.length || 0} work orders`);

      // Debug: Log raw data to see what we're getting
      if (statusFilter === 'APPROVED' && data && data.length === 0) {
        console.warn('[WorkOrderList] No APPROVED work orders found. Checking all statuses for debugging...');
        const debugQuery = await supabase
          .from('work_orders')
          .select('id, work_order_number, status, client_id')
          .in('client_id', accessibleClientIds);
        console.log('[WorkOrderList] All work orders for accessible clients:', debugQuery.data);
      }

      // Transform the nested data structure
      const transformedData = data?.map(wo => ({
        ...wo,
        weekly_statement: {
          week_number: (wo.weekly_statements as any)?.week_number,
          year: (wo.weekly_statements as any)?.year,
          week_start: (wo.weekly_statements as any)?.week_start,
          week_end: (wo.weekly_statements as any)?.week_end,
          project: {
            name: (wo.weekly_statements as any)?.projects?.name || 'Onbekend',
          },
        },
      })) || [];

      console.log('[WorkOrderList] Step 6: Setting work orders state');
      setWorkOrders(transformedData);
    } catch (err: any) {
      console.error('[WorkOrderList] Error fetching work orders:', err);

      // Clear timeout on error
      if (!timedOut) {
        clearTimeout(timeoutId);
      }

      // If the table doesn't exist yet, show a friendly message instead of error
      if (err.message?.includes("Could not find the table") || err.message?.includes("work_orders")) {
        setWorkOrders([]);
        setError(null);
        setLoading(false);
        return;
      }

      setError(err.message || 'Kon opdrachtbonnen niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon opdrachtbonnen niet laden',
        variant: 'destructive',
      });
    } finally {
      // Only set loading to false if not timed out (timeout already set it to false)
      if (!timedOut) {
        setLoading(false);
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

  const getStatusBadge = (workOrder: WorkOrder) => {
    // Check if expired
    if (workOrder.status === 'SENT' && workOrder.expiry_date) {
      const expiryDate = new Date(workOrder.expiry_date);
      if (expiryDate < new Date()) {
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Verlopen</Badge>;
      }
    }

    switch (workOrder.status) {
      case 'SENT':
        return <Badge className="bg-blue-500 text-white hover:bg-blue-600">Te Beoordelen</Badge>;
      case 'APPROVED':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Goedgekeurd</Badge>;
      case 'INVOICED':
        return <Badge className="bg-purple-600 text-white hover:bg-purple-700">Verzonden</Badge>;
      case 'REJECTED':
        return <Badge className="bg-red-500 text-white hover:bg-red-600">Afgewezen</Badge>;
      case 'EXPIRED':
        return <Badge className="bg-gray-500 text-white hover:bg-gray-600">Verlopen</Badge>;
      default:
        return <Badge variant="secondary">{workOrder.status}</Badge>;
    }
  };

  const getDaysUntilExpiry = (expiryDate: string | null): number | null => {
    if (!expiryDate) return null;
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diff = expiry.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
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

  // Empty state
  if (workOrders.length === 0) {
    // Check if no client access
    if (clientAccess.length === 0) {
      return (
        <EmptyState
          icon={Building2}
          title="Geen toegang tot klanten"
          description="Je account is nog niet gekoppeld aan een bedrijf. Neem contact op met ons kantoor om toegang te krijgen."
        />
      );
    }

    const emptyStateConfig = {
      SENT: {
        title: 'Geen opdrachtbonnen te beoordelen',
        description: 'Er zijn momenteel geen opdrachtbonnen die uw goedkeuring vereisen.',
      },
      APPROVED: {
        title: 'Geen goedgekeurde opdrachtbonnen',
        description: 'U heeft nog geen opdrachtbonnen goedgekeurd.',
      },
      INVOICED: {
        title: 'Geen verzonden facturen',
        description: 'Er zijn nog geen facturen verzonden voor uw goedgekeurde opdrachtbonnen.',
      },
      REJECTED: {
        title: 'Geen afgewezen opdrachtbonnen',
        description: 'U heeft geen opdrachtbonnen afgewezen.',
      },
      ALL: {
        title: 'Geen opdrachtbonnen',
        description: 'Er zijn nog geen opdrachtbonnen voor u beschikbaar. Deze functionaliteit wordt binnenkort geactiveerd.',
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
          onClick: fetchWorkOrders,
        }}
      />
    );
  }

  // Success - show work orders
  return (
    <div className="space-y-4">
      {/* Status Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <TabsList>
            <TabsTrigger value="SENT">Te Beoordelen</TabsTrigger>
            <TabsTrigger value="APPROVED">Goedgekeurd</TabsTrigger>
            <TabsTrigger value="INVOICED">Verzonden</TabsTrigger>
            <TabsTrigger value="REJECTED">Afgewezen</TabsTrigger>
            <TabsTrigger value="ALL">Alle</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" onClick={fetchWorkOrders}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Vernieuwen
          </Button>
        </div>

        <TabsContent value={statusFilter} className="mt-0">
          {/* Header with counts */}
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              {workOrders.length} opdrachtbon{workOrders.length !== 1 ? 'nen' : ''}
            </p>
          </div>

          {/* Work order cards */}
          {workOrders.map((workOrder) => {
            const daysUntilExpiry = getDaysUntilExpiry(workOrder.expiry_date);
            const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry <= 3 && daysUntilExpiry > 0;
            const isExpired = daysUntilExpiry !== null && daysUntilExpiry <= 0;

            return (
              <Card
                key={workOrder.id}
                className={`hover:shadow-medium transition-shadow ${isExpiringSoon ? 'border-orange-300' : ''} ${isExpired ? 'border-red-300 opacity-75' : ''}`}
              >
                <CardContent className="p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span className="font-semibold">{workOrder.work_order_number}</span>
                        <span className="text-sm text-muted-foreground">
                          • Week {workOrder.weekly_statement.week_number} - {workOrder.weekly_statement.year}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Building2 className="h-3 w-3" aria-hidden="true" />
                        <span>{workOrder.weekly_statement.project.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {format(new Date(workOrder.weekly_statement.week_start), 'd MMM', { locale: nl })} -{' '}
                          {format(new Date(workOrder.weekly_statement.week_end), 'd MMM yyyy', { locale: nl })}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {getStatusBadge(workOrder)}
                      {workOrder.status === 'SENT' && daysUntilExpiry !== null && (
                        <div className={`flex items-center gap-1 text-xs ${isExpiringSoon ? 'text-orange-600 font-medium' : 'text-muted-foreground'}`}>
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {daysUntilExpiry > 0
                              ? `${daysUntilExpiry} dag${daysUntilExpiry !== 1 ? 'en' : ''} over`
                              : 'Vandaag verlopen'
                            }
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Total Amount */}
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-semibold">
                        <Euro className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span>Totaal incl. BTW</span>
                      </div>
                      <div className="text-lg font-bold text-primary">
                        {formatCurrency(workOrder.total_including_btw)}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t flex items-center justify-end gap-2">
                    <Button
                      variant={workOrder.status === 'SENT' && !isExpired ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => onSelectWorkOrder?.(workOrder.id)}
                    >
                      {workOrder.status === 'SENT' && !isExpired ? (
                        <>
                          <CheckCircle className="h-4 w-4 mr-1" aria-hidden="true" />
                          Beoordelen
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
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WorkOrderList;
