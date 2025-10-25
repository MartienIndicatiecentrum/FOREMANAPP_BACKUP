import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, ClipboardList, LogOut, Building2 } from 'lucide-react';
import TimesheetForm from '@/components/foreman/TimesheetForm';
import TimesheetList from '@/components/foreman/TimesheetList';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeToggle } from '@/components/test-mode/TestModeToggle';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { WorkflowNavigatorToggle } from '@/components/workflow/WorkflowNavigatorToggle';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import { EnvDebug } from '@/components/EnvDebug';
import { DebugPanel } from '@/components/debug/DebugPanel';
import { safeTestModeCheck, isProduction } from '@/lib/test-mode';
import { checkAutoNavigate } from '@/lib/workflow-navigator';

const Foreman = () => {
  const { signOut, emergencyLogout, user, userRole } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('new');
  const [profile, setProfile] = useState<any>(null);
  const [editingTimesheetId, setEditingTimesheetId] = useState<string | null>(null);
  const isProgrammaticSwitch = useRef(false);

  // Check if user is from office (testing mode)
  const isOfficeUser = userRole === 'OFFICE' || userRole === 'ADMIN';

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!error && data) {
      setProfile(data);
    }
  };

  const handleEdit = (timesheetId: string) => {
    isProgrammaticSwitch.current = true;
    setEditingTimesheetId(timesheetId);
    setActiveTab('new');
  };

  const handleFormSuccess = async (timesheetId: string) => {
    setEditingTimesheetId(null);
    isProgrammaticSwitch.current = true;
    setActiveTab('history');

    // Check if timesheet was submitted (not just saved as draft)
    const { data: timesheet } = await supabase
      .from('timesheets')
      .select('status')
      .eq('id', timesheetId)
      .single();

    // If submitted, navigate to approval page
    if (timesheet?.status === 'SUBMITTED') {
      navigate(`/timesheet-approval/${timesheetId}`);
    } else {
      // Trigger workflow navigation to office timesheets tab with timesheet context
      checkAutoNavigate('timesheet_submitted', 'foreman', navigate, { timesheetId });
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    // If this is a manual tab switch (not programmatic), reset editing ID
    if (!isProgrammaticSwitch.current && value === 'new') {
      setEditingTimesheetId(null);
    }
    // Reset the flag for next time
    isProgrammaticSwitch.current = false;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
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
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-primary-hover" aria-hidden="true">
              <ClipboardList className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                Voorman App
                {isOfficeUser && (
                  <span className="ml-2 text-xs bg-accent text-accent-foreground px-2 py-1 rounded">
                    Test Modus
                  </span>
                )}
              </h1>
              <p className="text-sm text-muted-foreground">{profile?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AppGuideDialog variant="foreman" onNavigate={setActiveTab} />
            {!isProduction() && <TestModeMenu />}
            <PortalSwitcher variant="compact" />
            <Button 
              variant="outline" 
              size="sm" 
              onClick={async () => {
                console.log('🔓 [Foreman] Logout button clicked');
                try {
                  await signOut();
                } catch (error) {
                  console.error('🔓 [Foreman] Normal logout failed, using emergency logout:', error);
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

      <main id="main-content" className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Environment Debug - Temporary */}
        {!isProduction() && <EnvDebug />}
        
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

        <Card className="shadow-medium">
          <CardHeader className="border-b-2 border-blue-300">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-600">
                <Calendar className="h-5 w-5 text-blue-600" aria-hidden="true" />
                Dagstaten Beheer
              </div>
              <span className="text-xs text-red-600 font-bold bg-yellow-300 px-2 py-1">🔥 CODE UPDATED - v2.0.0 🔥</span>
            </CardTitle>
            <CardDescription>
              Registreer uren en materieel per locatie
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-blue-50 border border-blue-300">
                <TabsTrigger value="new" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Nieuwe Dagstaat</TabsTrigger>
                <TabsTrigger value="history" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Overzicht</TabsTrigger>
              </TabsList>

              <TabsContent value="new" className="mt-6">
                <TimesheetForm
                  timesheetId={editingTimesheetId}
                  onSuccess={handleFormSuccess}
                />
              </TabsContent>

              <TabsContent value="history" className="mt-6">
                <TimesheetList key={activeTab} onEdit={handleEdit} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      {/* Debug Panel - Shows data loading status */}
      {!isProduction() && <DebugPanel />}
    </div>
  );
};

export default Foreman;
