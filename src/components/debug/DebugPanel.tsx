import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Bug, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface DataStatus {
  name: string;
  count: number;
  loading: boolean;
  error: string | null;
  sample?: any;
}

export const DebugPanel = () => {
  const [isOpen, setIsOpen] = useState(true); // Auto-open by default
  const [dataStatuses, setDataStatuses] = useState<DataStatus[]>([
    { name: 'Locations', count: 0, loading: true, error: null },
    { name: 'Staff', count: 0, loading: true, error: null },
    { name: 'Functions', count: 0, loading: true, error: null },
    { name: 'Machines', count: 0, loading: true, error: null },
  ]);

  // Auto-fetch on mount
  useEffect(() => {
    console.log('[DebugPanel] Component mounted, starting auto-fetch...');
    fetchDebugData();
  }, []); // Empty deps = run once on mount

  const fetchDebugData = async () => {
    console.log('[DebugPanel] ========================================');
    console.log('[DebugPanel] Starting data fetch...');
    console.log('[DebugPanel] Supabase client:', supabase ? 'initialized' : 'NOT initialized');

    const startTime = Date.now();

    // Locations - WITHOUT is_active filter to test
    const { data: locations, error: locError } = await supabase
      .from('locations')
      .select('id, name, project_id, projects(name, client_id, clients(name))');

    console.log('[DebugPanel] Locations:', {
      count: locations?.length || 0,
      error: locError?.message || null,
      duration: Date.now() - startTime + 'ms',
      sample: locations?.[0]?.name
    });

    // Staff - WITHOUT is_active filter to test
    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .select('id, name, email');

    console.log('[DebugPanel] Staff (no filter):', staff?.length || 0, 'error:', staffError?.message);

    // Functions - WITHOUT is_active filter to test
    const { data: functions, error: funcError } = await supabase
      .from('functions')
      .select('id, code, name');

    console.log('[DebugPanel] Functions (no filter):', functions?.length || 0, 'error:', funcError?.message);

    // Machines - WITHOUT is_active filter to test
    const { data: machines, error: machError } = await supabase
      .from('machines')
      .select('id, name, unit');

    console.log('[DebugPanel] Machines:', machines?.length || 0, 'error:', machError?.message);

    setDataStatuses([
      {
        name: 'Locations',
        count: locations?.length || 0,
        loading: false,
        error: locError?.message || null,
        sample: locations?.[0]
      },
      {
        name: 'Staff',
        count: staff?.length || 0,
        loading: false,
        error: staffError?.message || null,
        sample: staff?.[0]
      },
      {
        name: 'Functions',
        count: functions?.length || 0,
        loading: false,
        error: funcError?.message || null,
        sample: functions?.[0]
      },
      {
        name: 'Machines',
        count: machines?.length || 0,
        loading: false,
        error: machError?.message || null,
        sample: machines?.[0]
      }
    ]);
  };

  const getStatusIcon = (status: DataStatus) => {
    if (status.loading) {
      return <AlertCircle className="h-4 w-4 text-yellow-500 animate-pulse" />;
    }
    if (status.error) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    if (status.count === 0) {
      return <AlertCircle className="h-4 w-4 text-orange-500" />;
    }
    return <CheckCircle className="h-4 w-4 text-green-500" />;
  };

  const getStatusBadge = (status: DataStatus) => {
    if (status.loading) {
      return <Badge variant="outline">Loading...</Badge>;
    }
    if (status.error) {
      return <Badge variant="destructive">Error</Badge>;
    }
    if (status.count === 0) {
      return <Badge variant="outline" className="bg-orange-100 text-orange-800">No Data</Badge>;
    }
    return <Badge variant="outline" className="bg-green-100 text-green-800">{status.count} records</Badge>;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      {!isOpen ? (
        <Button
          onClick={() => setIsOpen(true)}
          size="sm"
          variant="outline"
          className="bg-background shadow-lg"
        >
          <Bug className="h-4 w-4 mr-2" />
          Debug Info
        </Button>
      ) : (
        <Card className="shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Bug className="h-4 w-4" />
                Data Debug Panel
              </CardTitle>
              <Button
                onClick={() => setIsOpen(false)}
                size="sm"
                variant="ghost"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {dataStatuses.map((status) => (
              <div key={status.name} className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(status)}
                    <span className="text-sm font-medium">{status.name}</span>
                  </div>
                  {getStatusBadge(status)}
                </div>

                {status.error && (
                  <div className="text-xs text-red-600 ml-6">
                    Error: {status.error}
                  </div>
                )}

                {status.sample && !status.loading && !status.error && (
                  <div className="text-xs text-muted-foreground ml-6">
                    Sample: {status.sample.name || status.sample.code}
                  </div>
                )}
              </div>
            ))}

            <div className="pt-2 border-t">
              <Button
                onClick={fetchDebugData}
                size="sm"
                variant="outline"
                className="w-full"
              >
                Refresh Data
              </Button>
            </div>

            <div className="text-xs text-muted-foreground">
              💡 Open browser console (F12) for detailed logs
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
