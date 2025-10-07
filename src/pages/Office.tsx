import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, LogOut, DollarSign, Users, FileText } from 'lucide-react';
import RateCardManager from '@/components/office/RateCardManager';
import TimesheetOverview from '@/components/office/TimesheetOverview';

const Office = () => {
  const { signOut, user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-accent to-accent-hover">
              <Building2 className="h-5 w-5 text-accent-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Kantoorportaal</h1>
              <p className="text-sm text-muted-foreground">Beheer en facturatie</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Uitloggen
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="timesheets" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="timesheets">
              <FileText className="mr-2 h-4 w-4" />
              Dagstaten
            </TabsTrigger>
            <TabsTrigger value="rates">
              <DollarSign className="mr-2 h-4 w-4" />
              Tarieven
            </TabsTrigger>
            <TabsTrigger value="staff">
              <Users className="mr-2 h-4 w-4" />
              Personeel
            </TabsTrigger>
          </TabsList>

          <TabsContent value="timesheets" className="mt-6">
            <Card className="shadow-medium">
              <CardHeader>
                <CardTitle>Dagstaten Overzicht</CardTitle>
                <CardDescription>Ingediende dagstaten van voormannen</CardDescription>
              </CardHeader>
              <CardContent>
                <TimesheetOverview />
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
                <p className="text-muted-foreground text-center py-8">
                  Personeelsbeheer wordt geïmplementeerd in fase 2
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Office;
