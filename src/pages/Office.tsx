import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, LogOut, DollarSign, Users, FileText, Receipt, Wallet, LayoutDashboard, ClipboardList, FileImage, FileSignature, ExternalLink, CheckSquare, Shield, Settings, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import OfficeDashboard from '@/components/office/OfficeDashboard';
import RateCardManager from '@/components/office/RateCardManager';
import TimesheetOverview from '@/components/office/TimesheetOverview';
import WeeklyStatementGenerator from '@/components/office/WeeklyStatementGenerator';
import WeeklyStatementList from '@/components/office/WeeklyStatementList';
import EmployeeInvoiceOverview from '@/components/office/EmployeeInvoiceOverview';
import ZZPInvoiceManagement from '@/components/office/ZZPInvoiceManagement';
import StaffManagement from '@/components/office/StaffManagement';
import PDFSettings from '@/components/office/PDFSettings';
import WorkOrderManagement from '@/components/office/WorkOrderManagement';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeToggle } from '@/components/test-mode/TestModeToggle';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { WorkflowNavigatorToggle } from '@/components/workflow/WorkflowNavigatorToggle';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import { safeTestModeCheck, isProduction } from '@/lib/test-mode';
import { setupWorkflowListeners } from '@/lib/test-workflow-automation';
import { checkAutoNavigate } from '@/lib/workflow-navigator';

const Office = () => {
  const { signOut, emergencyLogout, user, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [statementPreFill, setStatementPreFill] = useState<{projectId: string; year: number; weekNumber: number} | null>(null);
  const [workflowContext, setWorkflowContext] = useState<any>(null);

  // Check for navigation state to set active tab and workflow context
  useEffect(() => {
    const state = location.state as { activeTab?: string; workflowContext?: any } | null;
    if (state?.activeTab) {
      setActiveTab(state.activeTab);
    }
    if (state?.workflowContext) {
      console.log('🧭 Office received workflow context:', state.workflowContext);
      setWorkflowContext(state.workflowContext);
    }
    // Clear the state after using it
    if (state?.activeTab || state?.workflowContext) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  // Test mode: Listen for workflow navigation events
  useEffect(() => {
    if (safeTestModeCheck()) {
      const cleanup = setupWorkflowListeners((step) => {
        console.log('🧪 Workflow event: navigating to', step);
        setActiveTab(step);
      });
      return cleanup;
    }
  }, []);

  const handleNavigateToStatements = (projectId: string, year: number, weekNumber: number) => {
    setStatementPreFill({ projectId, year, weekNumber });
    setActiveTab('statements');
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg"
      >
        Spring naar hoofdinhoud
      </a>

      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-accent to-accent-hover" aria-hidden="true">
              <Building2 className="h-5 w-5 text-accent-foreground" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Kantoorportaal</h1>
              <p className="text-sm text-muted-foreground">Beheer en facturatie</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AppGuideDialog variant="office" onNavigate={setActiveTab} />
            {!isProduction() && <TestModeMenu />}
            <PortalSwitcher variant="compact" />
            
            {/* Explicit navigation buttons */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/office')}
              title="Kantoorportaal"
            >
              <Building2 className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Kantoor</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/foreman')}
              title="Voorman App"
            >
              <ClipboardList className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Voorman</span>
            </Button>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={async () => {
                console.log('🔓 [Office] Logout button clicked');
                try {
                  await signOut();
                } catch (error) {
                  console.error('🔓 [Office] Normal logout failed, using emergency logout:', error);
                  emergencyLogout();
                }
              }} 
              aria-label="Uitloggen en terug naar inlogpagina"
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="container mx-auto px-4 py-6">
        {/* Test Mode Toggle */}
        {safeTestModeCheck() && (
          <div className="mb-6">
            <TestModeToggle />
          </div>
        )}

        {/* Workflow Navigator */}
        {!isProduction() && (
          <div className="mb-6">
            <WorkflowNavigatorToggle />
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" aria-hidden="true" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="timesheets">
              <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
              Dagstaten
            </TabsTrigger>
            <TabsTrigger value="approve">
              <CheckSquare className="mr-2 h-4 w-4" aria-hidden="true" />
              Goedkeuren
            </TabsTrigger>
            <TabsTrigger value="statements">
              <Receipt className="mr-2 h-4 w-4" aria-hidden="true" />
              Afrekenstaten
            </TabsTrigger>
            <TabsTrigger value="workorders">
              <FileSignature className="mr-2 h-4 w-4" aria-hidden="true" />
              Opdrachtbonnen
            </TabsTrigger>
            <TabsTrigger value="facturatie">
              <Wallet className="mr-2 h-4 w-4" aria-hidden="true" />
              Facturatie
            </TabsTrigger>
            <TabsTrigger value="rates">
              <DollarSign className="mr-2 h-4 w-4" aria-hidden="true" />
              Tarieven
            </TabsTrigger>
            <TabsTrigger value="staff">
              <Users className="mr-2 h-4 w-4" aria-hidden="true" />
              Personeel
            </TabsTrigger>
            <TabsTrigger value="instellingen">
              <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
              Instellingen
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <OfficeDashboard onNavigate={setActiveTab} />
          </TabsContent>

          <TabsContent value="timesheets" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Dagstaten Overzicht</CardTitle>
                <CardDescription>Alle dagstaten van voormannen</CardDescription>
              </CardHeader>
              <CardContent>
                <TimesheetOverview
                  onNavigateToStatements={handleNavigateToStatements}
                  workflowContext={workflowContext}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="approve" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Dagstaten Goedkeuren</CardTitle>
                <CardDescription>Bekijk en keur ingediende dagstaten goed</CardDescription>
              </CardHeader>
              <CardContent>
                <TimesheetOverview
                  onNavigateToStatements={handleNavigateToStatements}
                  workflowContext={workflowContext}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="statements" className="mt-6 space-y-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Nieuwe Afrekenstaat</CardTitle>
                <CardDescription>Maak een wekelijkse afrekenstaat aan per project</CardDescription>
              </CardHeader>
              <CardContent>
                <WeeklyStatementGenerator
                  onSuccess={() => {
                    setStatementPreFill(null);
                    // Trigger workflow navigation to workorders tab
                    checkAutoNavigate('statement_generated', 'office_statements', navigate);
                    // Reload after navigation delay
                    setTimeout(() => window.location.reload(), 2000);
                  }}
                  preFill={statementPreFill}
                  onClearPreFill={() => setStatementPreFill(null)}
                />
              </CardContent>
            </Card>

            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Afrekenstaten Overzicht</CardTitle>
                <CardDescription>Alle aangemaakte afrekenstaten</CardDescription>
              </CardHeader>
              <CardContent>
                <WeeklyStatementList />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="workorders" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Opdrachtbonnen Beheer</CardTitle>
                <CardDescription>Beheer en verzend opdrachtbonnen naar klanten</CardDescription>
              </CardHeader>
              <CardContent>
                <WorkOrderManagement />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="facturatie" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Facturatie Beheer</CardTitle>
                <CardDescription>Beheer facturen voor medewerkers en ZZP'ers</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="medewerkers" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="medewerkers">
                      <Users className="mr-2 h-4 w-4" aria-hidden="true" />
                      Medewerkers
                    </TabsTrigger>
                    <TabsTrigger value="zzp">
                      <Wallet className="mr-2 h-4 w-4" aria-hidden="true" />
                      ZZP'ers
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="medewerkers" className="mt-6">
                    <EmployeeInvoiceOverview />
                  </TabsContent>

                  <TabsContent value="zzp" className="mt-6">
                    <ZZPInvoiceManagement />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rates" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Tarieven Beheer</CardTitle>
                <CardDescription>Beheer uurtarieven per functie en dagtarieven materieel</CardDescription>
              </CardHeader>
              <CardContent>
                <RateCardManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="staff" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Personeel Beheer</CardTitle>
                <CardDescription>Beheer medewerkers en zzp'ers</CardDescription>
              </CardHeader>
              <CardContent>
                <StaffManagement />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="instellingen" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Instellingen</CardTitle>
                <CardDescription>PDF templates en systeeminstellingen</CardDescription>
              </CardHeader>
              <CardContent>
                <PDFSettings />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Office;
