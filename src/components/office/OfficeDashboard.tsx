import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Receipt,
  Wallet,
  DollarSign,
  Users,
  Clock,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface DashboardStats {
  pendingTimesheets: number;
  submittedTimesheets: number;
  draftStatements: number;
  pendingZZPInvoices: number;
  totalStaff: number;
  activeProjects: number;
}

interface QuickAction {
  title: string;
  description: string;
  icon: React.ElementType;
  action: () => void;
  variant?: 'default' | 'outline';
}

const OfficeDashboard = ({ onNavigate }: { onNavigate: (tab: string) => void }) => {
  const [stats, setStats] = useState<DashboardStats>({
    pendingTimesheets: 0,
    submittedTimesheets: 0,
    draftStatements: 0,
    pendingZZPInvoices: 0,
    totalStaff: 0,
    activeProjects: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardStats();
  }, []);

  const loadDashboardStats = async () => {
    const TIMEOUT_MS = 10000; // 10 second timeout
    let timeoutId: NodeJS.Timeout | null = null;
    let timedOut = false;

    try {
      setLoading(true);
      console.log('[Dashboard] Starting to load stats...');

      // Create timeout promise
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          reject(new Error('Dashboard loading timeout after 10 seconds'));
        }, TIMEOUT_MS);
      });

      // Execute all queries in parallel for faster loading
      const queryPromise = Promise.all([
        // Fetch submitted timesheets count
        supabase
          .from('v_timesheets')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'SUBMITTED')
          .then(result => {
            console.log('[Dashboard] Submitted timesheets:', result);
            return result;
          }),

        // Fetch draft timesheets count
        supabase
          .from('v_timesheets')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'DRAFT')
          .then(result => {
            console.log('[Dashboard] Draft timesheets:', result);
            return result;
          }),

        // Fetch draft weekly statements count
        supabase
          .from('v_weekly_statements')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'DRAFT')
          .then(result => {
            console.log('[Dashboard] Draft statements:', result);
            return result;
          }),

        // Fetch active staff count
        supabase
          .from('staff')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true)
          .then(result => {
            console.log('[Dashboard] Active staff:', result);
            return result;
          }),

        // Fetch active projects count
        supabase
          .from('projects')
          .select('*', { count: 'exact', head: true })
          .then(result => {
            console.log('[Dashboard] Active projects:', result);
            return result;
          })
      ]);

      // Race between timeout and queries
      const results = await Promise.race([queryPromise, timeoutPromise]) as any[];

      // If we got here, queries completed successfully
      if (timeoutId) clearTimeout(timeoutId);

      if (!timedOut && results) {
        const [
          { count: submittedCount },
          { count: draftCount },
          { count: statementsCount },
          { count: staffCount },
          { count: projectsCount }
        ] = results;

        console.log('[Dashboard] Stats loaded successfully:', {
          submittedCount,
          draftCount,
          statementsCount,
          staffCount,
          projectsCount
        });

        setStats({
          pendingTimesheets: draftCount || 0,
          submittedTimesheets: submittedCount || 0,
          draftStatements: statementsCount || 0,
          pendingZZPInvoices: 0, // This will be implemented later
          totalStaff: staffCount || 0,
          activeProjects: projectsCount || 0,
        });
      }
    } catch (error) {
      if (timeoutId) clearTimeout(timeoutId);

      console.error('[Dashboard] Error loading stats:', error);

      if (timedOut || (error instanceof Error && error.message.includes('timeout'))) {
        toast.error('Dashboard laden duurde te lang. Probeer de pagina te vernieuwen.');
      } else {
        toast.error('Fout bij laden van dashboard statistieken. Probeer opnieuw.');
      }

      // Set default stats on error
      setStats({
        pendingTimesheets: 0,
        submittedTimesheets: 0,
        draftStatements: 0,
        pendingZZPInvoices: 0,
        totalStaff: 0,
        activeProjects: 0,
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLoading(false);
      console.log('[Dashboard] Loading complete, setting loading to false');
    }
  };

  const quickActions: QuickAction[] = [
    {
      title: 'Dagstaten Verwerken',
      description: 'Bekijk en verwerk ingediende dagstaten',
      icon: FileText,
      action: () => onNavigate('timesheets'),
    },
    {
      title: 'Nieuwe Afrekenstaat',
      description: 'Maak een wekelijkse afrekenstaat aan',
      icon: Receipt,
      action: () => onNavigate('statements'),
    },
    {
      title: 'ZZP Facturen',
      description: 'Beheer ZZP facturen en betalingen',
      icon: Wallet,
      action: () => onNavigate('zzp'),
    },
    {
      title: 'Tarieven Beheren',
      description: 'Beheer uurtarieven en materieel',
      icon: DollarSign,
      action: () => onNavigate('rates'),
      variant: 'outline',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Overzicht van alle belangrijke informatie
          </p>
        </div>
        <Button onClick={loadDashboardStats} variant="outline" size="sm">
          <TrendingUp className="mr-2 h-4 w-4" />
          Vernieuwen
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('timesheets')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Ingediende Dagstaten
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.submittedTimesheets}</div>
            <p className="text-xs text-muted-foreground">
              Klaar voor verwerking
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('timesheets')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Concept Dagstaten
            </CardTitle>
            <Clock className="h-4 w-4 text-orange-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingTimesheets}</div>
            <p className="text-xs text-muted-foreground">
              Nog niet ingediend
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('statements')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Concept Afrekenstaten
            </CardTitle>
            <Receipt className="h-4 w-4 text-blue-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.draftStatements}</div>
            <p className="text-xs text-muted-foreground">
              Nog niet goedgekeurd
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('staff')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Actief Personeel
            </CardTitle>
            <Users className="h-4 w-4 text-purple-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStaff}</div>
            <p className="text-xs text-muted-foreground">
              Geregistreerde medewerkers
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('timesheets')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Actieve Projecten
            </CardTitle>
            <FileText className="h-4 w-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeProjects}</div>
            <p className="text-xs text-muted-foreground">
              Lopende projecten
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-all cursor-pointer hover:border-primary/50 group"
          onClick={() => onNavigate('zzp')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              ZZP Facturen
            </CardTitle>
            <Wallet className="h-4 w-4 text-yellow-600 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingZZPInvoices}</div>
            <p className="text-xs text-muted-foreground">
              Openstaand (fase 2)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Snelle Acties</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {quickActions.map((action) => (
            <Card
              key={action.title}
              className="hover:shadow-lg transition-all hover:border-primary/50 cursor-pointer group"
              onClick={action.action}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <action.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{action.title}</CardTitle>
                      <CardDescription className="text-sm">
                        {action.description}
                      </CardDescription>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>

      {/* Alerts Section */}
      {(stats.submittedTimesheets > 0 || stats.draftStatements > 0) && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-base">Aandachtspunten</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {stats.submittedTimesheets > 0 && (
                <li
                  className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors group/alert p-2 rounded-md hover:bg-orange-100 dark:hover:bg-orange-900/20"
                  onClick={() => onNavigate('timesheets')}
                >
                  <div className="h-1.5 w-1.5 rounded-full bg-orange-600 group-hover/alert:bg-primary" />
                  <span>
                    Er zijn <strong>{stats.submittedTimesheets}</strong> ingediende dagstaten die verwerkt kunnen worden
                  </span>
                  <ArrowRight className="h-4 w-4 ml-auto opacity-0 group-hover/alert:opacity-100 transition-opacity" />
                </li>
              )}
              {stats.draftStatements > 0 && (
                <li
                  className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors group/alert p-2 rounded-md hover:bg-orange-100 dark:hover:bg-orange-900/20"
                  onClick={() => onNavigate('statements')}
                >
                  <div className="h-1.5 w-1.5 rounded-full bg-orange-600 group-hover/alert:bg-primary" />
                  <span>
                    Er zijn <strong>{stats.draftStatements}</strong> concept afrekenstaten die goedgekeurd kunnen worden
                  </span>
                  <ArrowRight className="h-4 w-4 ml-auto opacity-0 group-hover/alert:opacity-100 transition-opacity" />
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default OfficeDashboard;
