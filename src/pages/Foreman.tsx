import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, ClipboardList, LogOut } from 'lucide-react';
import TimesheetForm from '@/components/foreman/TimesheetForm';
import TimesheetList from '@/components/foreman/TimesheetList';

const Foreman = () => {
  const { signOut, user } = useAuth();
  const [activeTab, setActiveTab] = useState('new');
  const [profile, setProfile] = useState<any>(null);
  const [editingTimesheetId, setEditingTimesheetId] = useState<string | null>(null);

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
    setEditingTimesheetId(timesheetId);
    setActiveTab('new');
  };

  const handleFormSuccess = () => {
    setEditingTimesheetId(null);
    setActiveTab('history');
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    // Reset editing ID when switching to "new" tab to ensure clean form
    if (value === 'new') {
      setEditingTimesheetId(null);
    }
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
              <h1 className="text-xl font-bold text-foreground">Voorman App</h1>
              <p className="text-sm text-muted-foreground">{profile?.full_name}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut} aria-label="Uitloggen en terug naar inlogpagina">
            <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
            Uitloggen
          </Button>
        </div>
      </header>

      <main id="main-content" className="container mx-auto px-4 py-6 max-w-4xl">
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
    </div>
  );
};

export default Foreman;
