import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Euro, RefreshCw, Building2, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { supabase } from '@/integrations/supabase/client';
import WeeklyStatementDetail from './WeeklyStatementDetail';

interface WeeklyStatement {
  id: string;
  week_number: number;
  year: number;
  week_start: string;
  week_end: string;
  status: 'DRAFT' | 'APPROVED' | 'SENT' | 'PAID';
  total_hours: number;
  total_staff_costs: number;
  total_machine_costs: number;
  total_costs: number;
  btw_percentage: number;
  btw_amount: number;
  total_including_btw: number;
  project: {
    name: string;
    client: {
      name: string;
    };
  };
  created_at: string;
}

const WeeklyStatementList = () => {
  const { toast } = useToast();
  const [statements, setStatements] = useState<WeeklyStatement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  useEffect(() => {
    fetchStatements();
  }, []);

  const fetchStatements = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
        .from('weekly_statements')
        .select(`
          id,
          week_number,
          year,
          week_start,
          week_end,
          status,
          total_hours,
          total_staff_costs,
          total_machine_costs,
          total_costs,
          btw_percentage,
          btw_amount,
          total_including_btw,
          created_at,
          project:projects(
            name,
            client:clients(name)
          )
        `)
        .order('year', { ascending: false })
        .order('week_number', { ascending: false })
        .limit(50);

      if (queryError) {
        console.error('Supabase query error:', queryError);
        throw new Error(queryError.message);
      }

      setStatements(data || []);
    } catch (err: any) {
      console.error('Error fetching statements:', err);
      setError(err.message || 'Kon afrekenstaten niet laden');
      toast({
        title: 'Fout bij laden',
        description: err.message || 'Kon afrekenstaten niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '€ 0,00';
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const getStatusBadge = (status: WeeklyStatement['status']) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'APPROVED':
        return <Badge className="bg-success text-success-foreground">Goedgekeurd</Badge>;
      case 'SENT':
        return <Badge className="bg-info text-info-foreground">Verzonden</Badge>;
      case 'PAID':
        return <Badge className="bg-primary text-primary-foreground">Betaald</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState message="Afrekenstaten laden..." />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        title="Fout bij laden afrekenstaten"
        message={error}
        onRetry={fetchStatements}
      />
    );
  }

  // Empty state
  if (statements.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Geen afrekenstaten"
        description="Er zijn nog geen afrekenstaten aangemaakt. Maak een nieuwe afrekenstaat aan per project."
        action={{
          label: 'Vernieuwen',
          onClick: fetchStatements,
        }}
      />
    );
  }

  // Success - show statements
  return (
    <div className="space-y-4">
      {/* Header met refresh button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {statements.length} afrekenstaat{statements.length !== 1 ? 'en' : ''}
        </p>
        <Button variant="outline" size="sm" onClick={fetchStatements}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Vernieuwen
        </Button>
      </div>

      {/* Statement cards */}
      {statements.map((statement) => (
        <Card key={statement.id} className="hover:shadow-medium transition-shadow">
          <CardContent className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-semibold">
                    Week {statement.week_number} - {statement.year}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    ({format(new Date(statement.week_start), 'd MMM', { locale: nl })} -{' '}
                    {format(new Date(statement.week_end), 'd MMM yyyy', { locale: nl })})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {statement.project.client.name} - {statement.project.name}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(statement.status)}
              </div>
            </div>

            {/* Content - Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
              {/* Hours */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Totaal uren</p>
                <p className="font-semibold">{statement.total_hours.toFixed(2)}u</p>
              </div>

              {/* Staff Costs */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Personeelskosten</p>
                <p className="font-semibold">{formatCurrency(statement.total_staff_costs)}</p>
              </div>

              {/* Machine Costs */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Materieelkosten</p>
                <p className="font-semibold">{formatCurrency(statement.total_machine_costs)}</p>
              </div>
            </div>

            {/* Totals */}
            <div className="pt-3 border-t space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotaal</span>
                <span className="font-semibold">{formatCurrency(statement.total_costs)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  BTW ({statement.btw_percentage}%)
                </span>
                <span className="font-semibold">{formatCurrency(statement.btw_amount)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center gap-2 font-semibold">
                  <Euro className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Totaal incl. BTW</span>
                </div>
                <div className="text-lg font-bold text-primary">
                  {formatCurrency(statement.total_including_btw)}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedStatementId(statement.id);
                  setDetailDialogOpen(true);
                }}
              >
                <Eye className="h-4 w-4 mr-1" aria-hidden="true" />
                Details
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Detail Dialog */}
      {selectedStatementId && (
        <WeeklyStatementDetail
          statementId={selectedStatementId}
          open={detailDialogOpen}
          onOpenChange={setDetailDialogOpen}
          onApproved={() => {
            // Refresh the list after approval
            fetchStatements();
          }}
        />
      )}
    </div>
  );
};

export default WeeklyStatementList;
