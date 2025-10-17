import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, LogOut, DollarSign, Users, FileText, Receipt, Wallet, LayoutDashboard, ClipboardList, FileImage, FileSignature } from 'lucide-react';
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

const Office = () => {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [statementPreFill, setStatementPreFill] = useState<{projectId: string; year: number; weekNumber: number} | null>(null);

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
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/foreman')}
              aria-label="Test voorman app"
              className="border-primary/50 hover:bg-primary/10"
            >
              <ClipboardList className="mr-2 h-4 w-4" aria-hidden="true" />
              Test Voorman App
            </Button>
            <Button variant="outline" size="sm" onClick={signOut} aria-label="Uitloggen en terug naar inlogpagina">
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="container mx-auto px-4 py-6">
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
            <TabsTrigger value="statements">
              <Receipt className="mr-2 h-4 w-4" aria-hidden="true" />
              Afrekenstaten
            </TabsTrigger>
            <TabsTrigger value="workorders">
              <FileSignature className="mr-2 h-4 w-4" aria-hidden="true" />
              Opdrachtbonnen
            </TabsTrigger>
            <TabsTrigger value="invoices">
              <Receipt className="mr-2 h-4 w-4" aria-hidden="true" />
              Facturen
            </TabsTrigger>
            <TabsTrigger value="zzp">
              <Wallet className="mr-2 h-4 w-4" aria-hidden="true" />
              ZZP Facturen
            </TabsTrigger>
            <TabsTrigger value="rates">
              <DollarSign className="mr-2 h-4 w-4" aria-hidden="true" />
              Tarieven
            </TabsTrigger>
            <TabsTrigger value="staff">
              <Users className="mr-2 h-4 w-4" aria-hidden="true" />
              Personeel
            </TabsTrigger>
            <TabsTrigger value="pdf">
              <FileImage className="mr-2 h-4 w-4" aria-hidden="true" />
              PDF
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <OfficeDashboard onNavigate={setActiveTab} />
          </TabsContent>

          <TabsContent value="timesheets" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Dagstaten Overzicht</CardTitle>
                <CardDescription>Ingediende dagstaten van voormannen</CardDescription>
              </CardHeader>
              <CardContent>
                <TimesheetOverview onNavigateToStatements={handleNavigateToStatements} />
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
                    window.location.reload();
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

          <TabsContent value="invoices" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Facturen Overzicht</CardTitle>
                <CardDescription>Factuuroverzicht van medewerkers per project en periode</CardDescription>
              </CardHeader>
              <CardContent>
                <EmployeeInvoiceOverview />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="zzp" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>ZZP Factuur Beheer</CardTitle>
                <CardDescription>Goedkeuren en betalen van ZZP facturen</CardDescription>
              </CardHeader>
              <CardContent>
                <ZZPInvoiceManagement />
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

          <TabsContent value="pdf" className="mt-6">
            <Card className="shadow-medium">
              <CardContent className="pt-6">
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
