import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientPortalAuth } from '@/hooks/useClientPortalAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileCheck, LogOut, User, Building2, Loader2, CheckCircle } from 'lucide-react';
import WorkOrderList from '@/components/client/WorkOrderList';
import WorkOrderDetail from '@/components/client/WorkOrderDetail';
import { WorkflowNavigatorToggle } from '@/components/workflow/WorkflowNavigatorToggle';
import { isProduction } from '@/lib/test-mode';

const ClientPortal = () => {
  const { clientUser, loading, signOut } = useClientPortalAuth();
  const navigate = useNavigate();
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'SENT' | 'APPROVED' | 'REJECTED' | 'ALL'>('SENT');
  const workOrdersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!loading && !clientUser) {
      navigate('/portal/login');
    }
  }, [clientUser, loading, navigate]);

  const handleSelectWorkOrder = (workOrderId: string) => {
    setSelectedWorkOrderId(workOrderId);
    setDetailDialogOpen(true);
  };

  const handleWorkOrderApproved = () => {
    // Refresh the work order list
    setRefreshTrigger(prev => prev + 1);
  };

  const handleWorkOrderRejected = () => {
    // Refresh the work order list
    setRefreshTrigger(prev => prev + 1);
  };

  const handleViewApprovedOrders = () => {
    setStatusFilter('APPROVED');
    // Scroll to work orders section
    setTimeout(() => {
      workOrdersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5">
        <Loader2 className="h-8 w-8 animate-spin text-accent" aria-label="Laden..." role="status" />
        <span className="sr-only">Portal laden...</span>
      </div>
    );
  }

  if (!clientUser) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/5 via-background to-primary/5">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-accent to-accent-hover">
              <FileCheck className="h-6 w-6 text-accent-foreground" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Klantportaal</h1>
              <p className="text-sm text-muted-foreground">Opdrachtbonnen Goedkeuring</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="font-medium">{clientUser.full_name}</span>
              {clientUser.job_title && (
                <span className="text-muted-foreground">• {clientUser.job_title}</span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                console.log('[Client Portal] Logout button clicked');
                signOut();
              }}
              aria-label="Uitloggen"
            >
              <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Workflow Navigator */}
        {!isProduction() && (
          <div className="mb-6">
            <WorkflowNavigatorToggle />
          </div>
        )}

        {/* Welcome Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" aria-hidden="true" />
              Welkom, {clientUser.full_name}
            </CardTitle>
            <CardDescription>
              Bekijk en keur opdrachtbonnen goed vanuit dit portal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card">
                <div className="flex items-start gap-3">
                  <FileCheck className="h-5 w-5 text-accent mt-0.5" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="font-medium">Opdrachtbonnen</p>
                    <p className="text-sm text-muted-foreground">
                      Bekijk en keur werkbonnen goed voor voltooide projecten
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleViewApprovedOrders}
                  className="w-full"
                >
                  <CheckCircle className="h-4 w-4 mr-2" aria-hidden="true" />
                  Bekijk Goedgekeurde Bonnen
                </Button>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <Building2 className="h-5 w-5 text-primary mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium">Contact Informatie</p>
                  <p className="text-sm text-muted-foreground">
                    {clientUser.email}
                    {clientUser.phone && ` • ${clientUser.phone}`}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Work Orders List */}
        <Card ref={workOrdersRef}>
          <CardHeader>
            <CardTitle>Opdrachtbonnen</CardTitle>
            <CardDescription>
              Bekijk en beoordeel opdrachtbonnen voor voltooide werkzaamheden
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WorkOrderList
              key={refreshTrigger}
              initialFilter={statusFilter}
              onSelectWorkOrder={handleSelectWorkOrder}
            />
          </CardContent>
        </Card>
      </main>

      {/* Work Order Detail Dialog */}
      <WorkOrderDetail
        workOrderId={selectedWorkOrderId}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        onApproved={handleWorkOrderApproved}
        onRejected={handleWorkOrderRejected}
      />

      {/* Footer */}
      <footer className="border-t mt-12 py-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>BouwApp Klantportaal • Veilig en versleuteld</p>
        </div>
      </footer>
    </div>
  );
};

export default ClientPortal;
