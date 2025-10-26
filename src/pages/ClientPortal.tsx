import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileCheck, LogOut, User, Building2, Loader2, CheckCircle } from 'lucide-react';
import WorkOrderList from '@/components/client/WorkOrderList';
import WorkOrderDetail from '@/components/client/WorkOrderDetail';
import { WorkflowNavigatorToggle } from '@/components/workflow/WorkflowNavigatorToggle';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { isProduction } from '@/lib/test-mode';

const ClientPortal = () => {
  const { user, userRoles, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'SENT' | 'APPROVED' | 'REJECTED' | 'INVOICED' | 'ALL'>('SENT');
  const workOrdersRef = useRef<HTMLDivElement>(null);

  // 🧪 TEST MODE: Skip login check for development/testing
  const TEST_MODE = !isProduction();

  // Check if user has CLIENT role
  const hasClientRole = userRoles.includes('CLIENT');

  useEffect(() => {
    // Skip login check in TEST MODE
    if (TEST_MODE) {
      console.log('🧪 [ClientPortal] TEST MODE: Skipping login check');
      return;
    }

    // Redirect to login if not authenticated
    // NOTE: CLIENT role check temporarily disabled for development
    if (!loading && !user) {
      navigate('/portal/login');
    }
  }, [user, loading, navigate, TEST_MODE]);

  // Fetch user profile
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => {
    if (user) {
      // Fetch profile from profiles table
      import('@/integrations/supabase/client').then(({ supabase }) => {
        supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
          .then(({ data }) => {
            if (data) setProfile(data);
          });
      });
    }
  }, [user]);

  // Auto-open work order detail if coming from office approval flow
  useEffect(() => {
    // In TEST_MODE, skip user check
    const shouldAutoOpen = TEST_MODE
      ? location.state?.openWorkOrderId && location.state?.autoOpenDetail
      : user && location.state?.openWorkOrderId && location.state?.autoOpenDetail;

    if (shouldAutoOpen) {
      console.log('🎯 [ClientPortal] Auto-opening work order:', location.state.openWorkOrderId);
      setSelectedWorkOrderId(location.state.openWorkOrderId);
      setDetailDialogOpen(true);
      // Clear the state to prevent re-opening on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [user, location.state, navigate, location.pathname, TEST_MODE]);

  const handleSelectWorkOrder = (workOrderId: string) => {
    setSelectedWorkOrderId(workOrderId);
    setDetailDialogOpen(true);
  };

  const handleWorkOrderApproved = () => {
    // Switch to APPROVED tab to show the newly approved work order
    setStatusFilter('APPROVED');
    // Refresh the work order list
    setRefreshTrigger(prev => prev + 1);
    // Scroll to work orders section
    setTimeout(() => {
      workOrdersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleWorkOrderRejected = () => {
    // Switch to REJECTED tab to show the newly rejected work order
    setStatusFilter('REJECTED');
    // Refresh the work order list
    setRefreshTrigger(prev => prev + 1);
    // Scroll to work orders section
    setTimeout(() => {
      workOrdersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleViewApprovedOrders = () => {
    console.log('[ClientPortal] handleViewApprovedOrders called');
    console.log('[ClientPortal] Current statusFilter:', statusFilter);
    console.log('[ClientPortal] Setting statusFilter to APPROVED');
    setStatusFilter('APPROVED');
    // Scroll to work orders section
    setTimeout(() => {
      workOrdersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  if (loading && !TEST_MODE) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5">
        <Loader2 className="h-8 w-8 animate-spin text-accent" aria-label="Laden..." role="status" />
        <span className="sr-only">Portal laden...</span>
      </div>
    );
  }

  // Skip user check in TEST MODE
  if (!TEST_MODE && !user) {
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

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-sm mr-2">
              <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="font-medium">{profile?.name || user?.email || (TEST_MODE ? 'Test Gebruiker' : '')}</span>
              {profile?.job_title && (
                <span className="text-muted-foreground">• {profile.job_title}</span>
              )}
              {TEST_MODE && !user && (
                <span className="text-xs bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded">TEST MODE</span>
              )}
            </div>
            <AppGuideDialog variant="office" />
            {!isProduction() && <TestModeMenu />}
            <PortalSwitcher variant="compact" />
            {user && (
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
            )}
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
              Welkom, {profile?.name || user?.email || (TEST_MODE ? 'Test Gebruiker' : 'Gast')}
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
                    {profile?.email || user?.email || (TEST_MODE ? 'test@example.com' : 'Geen email')}
                    {profile?.phone && ` • ${profile.phone}`}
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
