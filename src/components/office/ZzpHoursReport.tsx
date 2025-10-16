import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Building2, User, TrendingUp, Calendar, DollarSign, Clock } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ZzpHoursOverview {
  timesheet_id: string;
  date: string;
  year: number;
  week_number: number;
  location_name: string;
  project_name: string;
  client_name: string;
  total_staff: number;
  zzp_staff_count: number;
  regular_staff_count: number;
  zzp_hours: number;
  regular_hours: number;
  total_hours: number;
  zzp_percentage: number;
}

interface TimesheetCost {
  timesheet_id: string;
  date: string;
  status: string;
  location_name: string;
  project_name: string;
  client_name: string;
  regular_staff_cost: number;
  zzp_staff_cost: number;
  total_staff_cost: number;
  machine_cost: number;
  total_cost: number;
}

interface WeeklySummary {
  year: number;
  week_number: number;
  week_start: string;
  project_id: string;
  project_name: string;
  client_name: string;
  regular_hours: number;
  zzp_hours: number;
  total_hours: number;
  regular_cost: number;
  zzp_cost: number;
  total_staff_cost: number;
}

const ZzpHoursReport = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'hours' | 'costs' | 'weekly'>('hours');

  // Data states
  const [hoursData, setHoursData] = useState<ZzpHoursOverview[]>([]);
  const [costsData, setCostsData] = useState<TimesheetCost[]>([]);
  const [weeklyData, setWeeklyData] = useState<WeeklySummary[]>([]);

  // Filter states
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedClient, setSelectedClient] = useState<string>('all');
  const [selectedWeek, setSelectedWeek] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

  // Unique filter options
  const [projects, setProjects] = useState<string[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [weeks, setWeeks] = useState<number[]>([]);
  const [years, setYears] = useState<number[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Update filter options when data changes
    if (hoursData.length > 0) {
      setProjects([...new Set(hoursData.map(d => d.project_name))]);
      setClients([...new Set(hoursData.map(d => d.client_name))]);
      setWeeks([...new Set(hoursData.map(d => d.week_number))].sort((a, b) => b - a));
      setYears([...new Set(hoursData.map(d => d.year))].sort((a, b) => b - a));
    }
  }, [hoursData]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [hoursRes, costsRes, weeklyRes] = await Promise.all([
        supabase
          .from('v_zzp_hours_overview')
          .select('*')
          .order('date', { ascending: false }),
        supabase
          .from('v_timesheet_costs')
          .select('*')
          .order('date', { ascending: false }),
        supabase
          .from('v_weekly_cost_summary')
          .select('*')
          .order('year', { ascending: false })
          .order('week_number', { ascending: false }),
      ]);

      if (hoursRes.error) throw hoursRes.error;
      if (costsRes.error) throw costsRes.error;
      if (weeklyRes.error) throw weeklyRes.error;

      if (hoursRes.data) setHoursData(hoursRes.data);
      if (costsRes.data) setCostsData(costsRes.data);
      if (weeklyRes.data) setWeeklyData(weeklyRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon ZZP gegevens niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate summary statistics
  const calculateSummary = (data: ZzpHoursOverview[]) => {
    const filtered = filterHoursData(data);

    return {
      totalHours: filtered.reduce((sum, d) => sum + d.total_hours, 0),
      zzpHours: filtered.reduce((sum, d) => sum + d.zzp_hours, 0),
      regularHours: filtered.reduce((sum, d) => sum + d.regular_hours, 0),
      avgZzpPercentage: filtered.length > 0
        ? filtered.reduce((sum, d) => sum + (d.zzp_percentage || 0), 0) / filtered.length
        : 0,
    };
  };

  const calculateCostSummary = (data: TimesheetCost[]) => {
    const filtered = filterCostsData(data);

    return {
      totalCost: filtered.reduce((sum, d) => sum + d.total_staff_cost, 0),
      zzpCost: filtered.reduce((sum, d) => sum + d.zzp_staff_cost, 0),
      regularCost: filtered.reduce((sum, d) => sum + d.regular_staff_cost, 0),
      avgCostDifference: filtered.length > 0
        ? ((filtered.reduce((sum, d) => sum + d.zzp_staff_cost, 0) -
            filtered.reduce((sum, d) => sum + d.regular_staff_cost, 0)) / filtered.length)
        : 0,
    };
  };

  // Filter functions
  const filterHoursData = (data: ZzpHoursOverview[]) => {
    return data.filter(item => {
      if (selectedProject !== 'all' && item.project_name !== selectedProject) return false;
      if (selectedClient !== 'all' && item.client_name !== selectedClient) return false;
      if (selectedWeek !== 'all' && item.week_number !== parseInt(selectedWeek)) return false;
      if (selectedYear !== 'all' && item.year !== parseInt(selectedYear)) return false;
      return true;
    });
  };

  const filterCostsData = (data: TimesheetCost[]) => {
    return data.filter(item => {
      if (selectedProject !== 'all' && item.project_name !== selectedProject) return false;
      if (selectedClient !== 'all' && item.client_name !== selectedClient) return false;
      return true;
    });
  };

  const filterWeeklyData = (data: WeeklySummary[]) => {
    return data.filter(item => {
      if (selectedProject !== 'all' && item.project_name !== selectedProject) return false;
      if (selectedClient !== 'all' && item.client_name !== selectedClient) return false;
      if (selectedYear !== 'all' && item.year !== parseInt(selectedYear)) return false;
      return true;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const summary = calculateSummary(hoursData);
  const costSummary = calculateCostSummary(costsData);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">ZZP Uren & Kosten Rapportage</h2>
          <p className="text-muted-foreground">Overzicht van ZZP uren versus reguliere uren en kosten</p>
        </div>
        <Button onClick={fetchData} variant="outline">
          <TrendingUp className="mr-2 h-4 w-4" />
          Vernieuwen
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-gradient-to-br from-slate-50 to-gray-50 border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Jaar</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle jaren</SelectItem>
                  {years.map(year => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Week</Label>
              <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle weken</SelectItem>
                  {weeks.map(week => (
                    <SelectItem key={week} value={week.toString()}>Week {week}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Klant</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle klanten</SelectItem>
                  {clients.map(client => (
                    <SelectItem key={client} value={client}>{client}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={selectedProject} onValueChange={setSelectedProject}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle projecten</SelectItem>
                  {projects.map(project => (
                    <SelectItem key={project} value={project}>{project}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Totaal Uren</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              ZZP: {summary.zzpHours.toFixed(1)} | Regulier: {summary.regularHours.toFixed(1)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ZZP Percentage</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.avgZzpPercentage.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Gemiddeld ZZP aandeel
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Totale Kosten</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">EUR {costSummary.totalCost.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              ZZP: EUR {costSummary.zzpCost.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kostenverschil</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              EUR {(costSummary.zzpCost - costSummary.regularCost).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              ZZP vs Regulier verschil
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for different views */}
      <Tabs value={activeView} onValueChange={(v: any) => setActiveView(v)} className="w-full">
        <TabsList className="grid w-full max-w-xl grid-cols-3">
          <TabsTrigger value="hours">
            <Clock className="h-4 w-4 mr-1" />
            Uren Overzicht
          </TabsTrigger>
          <TabsTrigger value="costs">
            <DollarSign className="h-4 w-4 mr-1" />
            Kosten Detail
          </TabsTrigger>
          <TabsTrigger value="weekly">
            <Calendar className="h-4 w-4 mr-1" />
            Week Samenvatting
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hours">
          <HoursOverviewTable data={filterHoursData(hoursData)} />
        </TabsContent>

        <TabsContent value="costs">
          <CostsDetailTable data={filterCostsData(costsData)} />
        </TabsContent>

        <TabsContent value="weekly">
          <WeeklySummaryTable data={filterWeeklyData(weeklyData)} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Hours Overview Table Component
const HoursOverviewTable = ({ data }: { data: ZzpHoursOverview[] }) => {
  if (data.length === 0) {
    return (
      <Card className="p-8">
        <p className="text-center text-muted-foreground">Geen uren gegevens gevonden</p>
      </Card>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Datum</TableHead>
            <TableHead>Week</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Locatie</TableHead>
            <TableHead>Medewerkers</TableHead>
            <TableHead className="text-right">ZZP Uren</TableHead>
            <TableHead className="text-right">Regulier Uren</TableHead>
            <TableHead className="text-right">Totaal</TableHead>
            <TableHead className="text-right">ZZP %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.timesheet_id}>
              <TableCell>{new Date(row.date).toLocaleDateString('nl-NL')}</TableCell>
              <TableCell>
                <Badge variant="outline">Week {row.week_number}</Badge>
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">{row.project_name}</div>
                  <div className="text-sm text-muted-foreground">{row.client_name}</div>
                </div>
              </TableCell>
              <TableCell>{row.location_name}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="gap-1">
                    <Building2 className="h-3 w-3" />
                    {row.zzp_staff_count}
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <User className="h-3 w-3" />
                    {row.regular_staff_count}
                  </Badge>
                </div>
              </TableCell>
              <TableCell className="text-right font-mono text-blue-600">
                {row.zzp_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right font-mono">
                {row.regular_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right font-mono font-bold">
                {row.total_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right">
                <Badge variant={row.zzp_percentage > 50 ? 'default' : 'secondary'}>
                  {row.zzp_percentage?.toFixed(1)}%
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// Costs Detail Table Component
const CostsDetailTable = ({ data }: { data: TimesheetCost[] }) => {
  if (data.length === 0) {
    return (
      <Card className="p-8">
        <p className="text-center text-muted-foreground">Geen kosten gegevens gevonden</p>
      </Card>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Datum</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Locatie</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Regulier Kosten</TableHead>
            <TableHead className="text-right">ZZP Kosten</TableHead>
            <TableHead className="text-right">Personeel Totaal</TableHead>
            <TableHead className="text-right">Materieel</TableHead>
            <TableHead className="text-right">Totaal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.timesheet_id}>
              <TableCell>{new Date(row.date).toLocaleDateString('nl-NL')}</TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">{row.project_name}</div>
                  <div className="text-sm text-muted-foreground">{row.client_name}</div>
                </div>
              </TableCell>
              <TableCell>{row.location_name}</TableCell>
              <TableCell>
                <Badge variant={row.status === 'SUBMITTED' ? 'default' : 'secondary'}>
                  {row.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-mono">
                EUR {row.regular_staff_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono text-blue-600">
                EUR {row.zzp_staff_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono font-bold">
                EUR {row.total_staff_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono text-muted-foreground">
                EUR {row.machine_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono font-bold text-green-600">
                EUR {row.total_cost.toFixed(2)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// Weekly Summary Table Component
const WeeklySummaryTable = ({ data }: { data: WeeklySummary[] }) => {
  if (data.length === 0) {
    return (
      <Card className="p-8">
        <p className="text-center text-muted-foreground">Geen week gegevens gevonden</p>
      </Card>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Week</TableHead>
            <TableHead>Project</TableHead>
            <TableHead className="text-right">ZZP Uren</TableHead>
            <TableHead className="text-right">Regulier Uren</TableHead>
            <TableHead className="text-right">Totaal Uren</TableHead>
            <TableHead className="text-right">ZZP Kosten</TableHead>
            <TableHead className="text-right">Regulier Kosten</TableHead>
            <TableHead className="text-right">Totaal Kosten</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row, idx) => (
            <TableRow key={`${row.year}-${row.week_number}-${row.project_id}`}>
              <TableCell>
                <div>
                  <Badge variant="outline">Week {row.week_number}</Badge>
                  <div className="text-sm text-muted-foreground mt-1">{row.year}</div>
                </div>
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">{row.project_name}</div>
                  <div className="text-sm text-muted-foreground">{row.client_name}</div>
                </div>
              </TableCell>
              <TableCell className="text-right font-mono text-blue-600">
                {row.zzp_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right font-mono">
                {row.regular_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right font-mono font-bold">
                {row.total_hours.toFixed(1)}h
              </TableCell>
              <TableCell className="text-right font-mono text-blue-600">
                EUR {row.zzp_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono">
                EUR {row.regular_cost.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-mono font-bold text-green-600">
                EUR {row.total_staff_cost.toFixed(2)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default ZzpHoursReport;
