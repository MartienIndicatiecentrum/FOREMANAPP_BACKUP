import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Trash2, LogOut, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { PortalSwitcher } from '@/components/ui/portal-switcher';
import AppGuideDialog from '@/components/ui/app-guide-dialog';
import { TestModeMenu } from '@/components/test-mode/TestModeMenu';
import { isProduction } from '@/lib/test-mode';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const AdminPanel = () => {
  const { signOut, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [stats, setStats] = useState({
    timesheets: 0,
    weeklyStatements: 0,
    workOrders: 0,
  });

  // Redirect if not admin
  if (userRole !== 'ADMIN') {
    navigate('/');
    return null;
  }

  const fetchStats = async () => {
    try {
      const [timesheetsRes, statementsRes, workOrdersRes] = await Promise.all([
        supabase.from('timesheets').select('id', { count: 'exact', head: true }),
        supabase.from('weekly_statements').select('id', { count: 'exact', head: true }),
        supabase.from('work_orders').select('id', { count: 'exact', head: true }),
      ]);

      setStats({
        timesheets: timesheetsRes.count || 0,
        weeklyStatements: statementsRes.count || 0,
        workOrders: workOrdersRes.count || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const deleteAllTimesheets = async () => {
    setDeleting('timesheets');
    try {
      // Delete in correct order due to foreign key constraints
      // 1. Delete machine usage
      await supabase.from('machine_usage').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      // 2. Delete overtime hours
      await supabase.from('overtime_hours').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      // 3. Delete timesheet entries
      await supabase.from('timesheet_entries').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      // 4. Delete timesheets
      const { error } = await supabase.from('timesheets').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) throw error;

      toast({
        title: 'Dagstaten verwijderd',
        description: 'Alle dagstaten en gerelateerde data zijn verwijderd',
      });

      await fetchStats();
    } catch (error: any) {
      console.error('Error deleting timesheets:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message || 'Kon dagstaten niet verwijderen',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const deleteAllWeeklyStatements = async () => {
    setDeleting('statements');
    try {
      const { error } = await supabase
        .from('weekly_statements')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) throw error;

      toast({
        title: 'Weekstaten verwijderd',
        description: 'Alle weekstaten zijn verwijderd',
      });

      await fetchStats();
    } catch (error: any) {
      console.error('Error deleting weekly statements:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message || 'Kon weekstaten niet verwijderen',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const deleteAllWorkOrders = async () => {
    setDeleting('workorders');
    try {
      const { error } = await supabase
        .from('work_orders')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) throw error;

      toast({
        title: 'Opdrachtbonnen verwijderd',
        description: 'Alle opdrachtbonnen zijn verwijderd',
      });

      await fetchStats();
    } catch (error: any) {
      console.error('Error deleting work orders:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message || 'Kon opdrachtbonnen niet verwijderen',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const deleteEverything = async () => {
    setDeleting('all');
    try {
      // Delete in correct order due to foreign key constraints
      await supabase.from('machine_usage').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('overtime_hours').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('timesheet_entries').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('work_orders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('weekly_statements').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('timesheets').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      toast({
        title: 'Alles verwijderd',
        description: 'Alle data is succesvol verwijderd',
      });

      await fetchStats();
    } catch (error: any) {
      console.error('Error deleting everything:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message || 'Kon niet alles verwijderen',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-destructive/5">
      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-destructive to-destructive/80">
              <Shield className="h-5 w-5 text-destructive-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Admin Panel</h1>
              <p className="text-sm text-muted-foreground">Beheer systeem data</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AppGuideDialog variant="office" />
            {!isProduction() && <TestModeMenu />}
            <PortalSwitcher variant="compact" />
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                console.log('🔓 [AdminPanel] Logout button clicked');
                try {
                  await signOut();
                } catch (error) {
                  console.error('🔓 [AdminPanel] Logout failed:', error);
                }
              }}
              aria-label="Uitloggen en terug naar inlogpagina"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Card className="shadow-medium border-destructive/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Gevaarlijke Acties
            </CardTitle>
            <CardDescription>
              Verwijder test data uit de database. Deze acties kunnen niet ongedaan worden gemaakt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStats}
              className="mb-4"
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Ververs Statistieken
            </Button>

            {/* Timesheets */}
            <Card className="border-orange-200 bg-orange-50/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">Dagstaten</h3>
                    <p className="text-sm text-muted-foreground">
                      {stats.timesheets} dagstaten (inclusief alle entries, overuren en materieel)
                    </p>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleting !== null}
                    >
                      {deleting === 'timesheets' ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verwijderen...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Verwijder Alle Dagstaten
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Weet je het zeker?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Dit verwijdert ALLE dagstaten inclusief medewerkers, overuren en materieel. Deze actie kan niet ongedaan worden gemaakt.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuleren</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={deleteAllTimesheets}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Ja, verwijder alles
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>

            {/* Weekly Statements */}
            <Card className="border-orange-200 bg-orange-50/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">Weekstaten</h3>
                    <p className="text-sm text-muted-foreground">
                      {stats.weeklyStatements} weekstaten
                    </p>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleting !== null}
                    >
                      {deleting === 'statements' ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verwijderen...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Verwijder Alle Weekstaten
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Weet je het zeker?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Dit verwijdert ALLE weekstaten. Deze actie kan niet ongedaan worden gemaakt.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuleren</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={deleteAllWeeklyStatements}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Ja, verwijder alles
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>

            {/* Work Orders */}
            <Card className="border-orange-200 bg-orange-50/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">Opdrachtbonnen</h3>
                    <p className="text-sm text-muted-foreground">
                      {stats.workOrders} opdrachtbonnen
                    </p>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleting !== null}
                    >
                      {deleting === 'workorders' ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verwijderen...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Verwijder Alle Opdrachtbonnen
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Weet je het zeker?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Dit verwijdert ALLE opdrachtbonnen. Deze actie kan niet ongedaan worden gemaakt.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuleren</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={deleteAllWorkOrders}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Ja, verwijder alles
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>

            {/* Delete Everything */}
            <Card className="border-red-500 bg-red-50/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-red-600">Verwijder Alles</h3>
                    <p className="text-sm text-muted-foreground">
                      Verwijder ALLE dagstaten, weekstaten en opdrachtbonnen in één keer
                    </p>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleting !== null}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {deleting === 'all' ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verwijderen...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Verwijder Alles
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-red-600">
                        Weet je het ABSOLUUT zeker?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Dit verwijdert ALLE dagstaten, weekstaten en opdrachtbonnen inclusief alle gerelateerde data.
                        Deze actie kan NIET ongedaan worden gemaakt!
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuleren</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={deleteEverything}
                        className="bg-red-600 text-white hover:bg-red-700"
                      >
                        Ja, verwijder ALLES
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AdminPanel;
