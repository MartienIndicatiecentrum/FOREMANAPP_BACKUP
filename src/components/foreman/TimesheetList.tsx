import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Calendar, MapPin, Users, Wrench, Edit, Trash2, Unlock, Lock } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface Timesheet {
  id: string;
  date: string;
  status: string;
  notes: string;
  location: {
    name: string;
    project: {
      name: string;
      client: { name: string };
    };
  };
  timesheet_entries: Array<{
    staff: { full_name: string };
    function: { label: string };
    hours_decimal: number;
  }>;
  machine_usage: Array<{
    machine: { name: string };
    qty_hours: number;
    qty_days: number;
  }>;
}

interface TimesheetListProps {
  onEdit?: (timesheetId: string) => void;
}

const TimesheetList = ({ onEdit }: TimesheetListProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [timesheetToDelete, setTimesheetToDelete] = useState<string | null>(null);
  const [unlockConfirmOpen, setUnlockConfirmOpen] = useState(false);
  const [unlockCodeOpen, setUnlockCodeOpen] = useState(false);
  const [timesheetToUnlock, setTimesheetToUnlock] = useState<string | null>(null);
  const [unlockCode, setUnlockCode] = useState('');
  const [lockConfirmOpen, setLockConfirmOpen] = useState(false);
  const [lockCodeOpen, setLockCodeOpen] = useState(false);
  const [timesheetToLock, setTimesheetToLock] = useState<string | null>(null);
  const [lockCode, setLockCode] = useState('');

  useEffect(() => {
    if (user) {
      fetchTimesheets();
    }
  }, [user]);

  const fetchTimesheets = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('timesheets')
        .select(`
          id,
          date,
          status,
          notes,
          location:locations(
            name,
            project:projects(
              name,
              client:clients(name)
            )
          ),
          timesheet_entries(
            staff:staff(full_name),
            function:functions(label),
            hours_decimal
          ),
          machine_usage(
            machine:machines(name),
            qty_hours,
            qty_days
          )
        `)
        .eq('foreman_id', user.id)
        .order('date', { ascending: false })
        .limit(20);

      if (error) throw error;
      setTimesheets(data as any || []);
    } catch (error) {
      console.error('Error fetching timesheets:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="secondary">Concept</Badge>;
      case 'SUBMITTED':
        return <Badge className="bg-success text-success-foreground">Ingediend</Badge>;
      case 'LOCKED':
        return <Badge variant="outline">Vergrendeld</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleDeleteClick = (timesheetId: string) => {
    setTimesheetToDelete(timesheetId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!timesheetToDelete) return;

    try {
      // Verwijder eerst de gerelateerde timesheet_entries
      const { error: entriesError } = await supabase
        .from('timesheet_entries')
        .delete()
        .eq('timesheet_id', timesheetToDelete);

      if (entriesError) throw entriesError;

      // Verwijder de machine_usage
      const { error: machineError } = await supabase
        .from('machine_usage')
        .delete()
        .eq('timesheet_id', timesheetToDelete);

      if (machineError) throw machineError;

      // Verwijder de timesheet zelf
      const { error: timesheetError } = await supabase
        .from('timesheets')
        .delete()
        .eq('id', timesheetToDelete);

      if (timesheetError) throw timesheetError;

      toast({
        title: 'Dagstaat verwijderd',
        description: 'De dagstaat is succesvol verwijderd',
      });

      // Refresh de lijst
      fetchTimesheets();
    } catch (error: any) {
      console.error('Error deleting timesheet:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setTimesheetToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setTimesheetToDelete(null);
  };

  const handleUnlockClick = (timesheetId: string) => {
    setTimesheetToUnlock(timesheetId);
    setUnlockConfirmOpen(true);
  };

  const handleUnlockConfirmContinue = () => {
    setUnlockConfirmOpen(false);
    setUnlockCodeOpen(true);
  };

  const handleUnlockConfirmCancel = () => {
    setUnlockConfirmOpen(false);
    setTimesheetToUnlock(null);
  };

  const handleUnlockCodeSubmit = async () => {
    if (unlockCode !== '1234') {
      toast({
        title: 'Onjuiste code',
        description: 'De ingevoerde code is niet correct',
        variant: 'destructive',
      });
      return;
    }

    if (!timesheetToUnlock) return;

    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'DRAFT' })
        .eq('id', timesheetToUnlock);

      if (error) throw error;

      toast({
        title: 'Dagstaat ontgrendeld',
        description: 'De dagstaat is teruggezet naar concept en kan nu worden bewerkt',
      });

      // Refresh de lijst
      fetchTimesheets();
    } catch (error: any) {
      console.error('Error unlocking timesheet:', error);
      toast({
        title: 'Fout bij ontgrendelen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUnlockCodeOpen(false);
      setTimesheetToUnlock(null);
      setUnlockCode('');
    }
  };

  const handleUnlockCodeCancel = () => {
    setUnlockCodeOpen(false);
    setTimesheetToUnlock(null);
    setUnlockCode('');
  };

  const handleLockClick = (timesheetId: string) => {
    setTimesheetToLock(timesheetId);
    setLockConfirmOpen(true);
  };

  const handleLockConfirmContinue = () => {
    setLockConfirmOpen(false);
    setLockCodeOpen(true);
  };

  const handleLockConfirmCancel = () => {
    setLockConfirmOpen(false);
    setTimesheetToLock(null);
  };

  const handleLockCodeSubmit = async () => {
    if (lockCode !== '1234') {
      toast({
        title: 'Onjuiste code',
        description: 'De ingevoerde code is niet correct',
        variant: 'destructive',
      });
      return;
    }

    if (!timesheetToLock) return;

    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: 'LOCKED' })
        .eq('id', timesheetToLock);

      if (error) throw error;

      toast({
        title: 'Dagstaat vergrendeld',
        description: 'De dagstaat is vergrendeld en kan niet meer worden bewerkt',
      });

      // Refresh de lijst
      fetchTimesheets();
    } catch (error: any) {
      console.error('Error locking timesheet:', error);
      toast({
        title: 'Fout bij vergrendelen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLockCodeOpen(false);
      setTimesheetToLock(null);
      setLockCode('');
    }
  };

  const handleLockCodeCancel = () => {
    setLockCodeOpen(false);
    setTimesheetToLock(null);
    setLockCode('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (timesheets.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Nog geen dagstaten</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {timesheets.map((timesheet) => (
          <Card key={timesheet.id} className="hover:shadow-medium transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-semibold">
                    {format(new Date(timesheet.date), 'EEEE d MMMM yyyy', { locale: nl })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span>
                    {timesheet.location.project.client.name} - {timesheet.location.project.name} - {timesheet.location.name}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(timesheet.status)}
                {timesheet.status === 'DRAFT' && (
                  <div className="flex gap-1">
                    {onEdit && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit(timesheet.id)}
                              aria-label="Dagstaat aanpassen"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Aanpassen</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleLockClick(timesheet.id)}
                            aria-label="Dagstaat vergrendelen"
                          >
                            <Lock className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Vergrendelen</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(timesheet.id)}
                            aria-label="Dagstaat verwijderen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Verwijderen</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                )}
                {timesheet.status === 'LOCKED' && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleUnlockClick(timesheet.id)}
                          aria-label="Dagstaat ontgrendelen"
                        >
                          <Unlock className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Ontgrendelen</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Medewerkers ({timesheet.timesheet_entries.length})</span>
                </div>
                <div className="space-y-1 pl-6">
                  {timesheet.timesheet_entries.map((entry, idx) => (
                    <div key={idx} className="text-xs">
                      {entry.staff.full_name} - {entry.function.label} ({entry.hours_decimal}u)
                    </div>
                  ))}
                </div>
              </div>

              {timesheet.machine_usage.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                    <Wrench className="h-4 w-4" />
                    <span className="font-medium">Materieel ({timesheet.machine_usage.length})</span>
                  </div>
                  <div className="space-y-1 pl-6">
                    {timesheet.machine_usage.map((usage, idx) => (
                      <div key={idx} className="text-xs">
                        {usage.machine.name} 
                        {usage.qty_hours > 0 && ` (${usage.qty_hours}u)`}
                        {usage.qty_days > 0 && ` (${usage.qty_days}d)`}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {timesheet.notes && (
              <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                {timesheet.notes}
              </div>
            )}
          </CardContent>
        </Card>
        ))}
      </div>

      {/* Bevestigingsdialoog voor verwijderen */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dagstaat verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je deze dagstaat wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleDeleteCancel}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Eerste bevestigingsdialoog voor ontgrendelen */}
      <AlertDialog open={unlockConfirmOpen} onOpenChange={setUnlockConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Unlock className="h-5 w-5 text-amber-500" />
              Dagstaat ontgrendelen?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt een vergrendelde dagstaat terug te zetten naar concept.
              Dit betekent dat de dagstaat weer bewerkt kan worden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
            <p className="text-sm text-amber-900">
              <strong>Let op:</strong> Deze actie vereist een beveiligingscode om onbedoelde wijzigingen te voorkomen.
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleUnlockConfirmCancel}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlockConfirmContinue}>
              Doorgaan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Code verificatie dialoog voor ontgrendelen */}
      <AlertDialog open={unlockCodeOpen} onOpenChange={setUnlockCodeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Unlock className="h-5 w-5 text-amber-500" />
              Beveiligingscode invoeren
            </AlertDialogTitle>
            <AlertDialogDescription>
              Voer de beveiligingscode in om de dagstaat te ontgrendelen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="unlock-code">Beveiligingscode</Label>
              <Input
                id="unlock-code"
                type="password"
                placeholder="Voer code in"
                value={unlockCode}
                onChange={(e) => setUnlockCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleUnlockCodeSubmit();
                  }
                }}
                autoFocus
                className="text-lg h-12 text-center tracking-widest"
                maxLength={4}
              />
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
              <p className="text-xs text-blue-900">
                <strong>Tip:</strong> Neem contact op met je beheerder als je de code niet weet.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleUnlockCodeCancel}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlockCodeSubmit}>
              Ontgrendelen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Eerste bevestigingsdialoog voor vergrendelen */}
      <AlertDialog open={lockConfirmOpen} onOpenChange={setLockConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-blue-500" />
              Dagstaat vergrendelen?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt een concept dagstaat te vergrendelen.
              Dit betekent dat de dagstaat niet meer bewerkt kan worden zonder eerst te ontgrendelen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
            <p className="text-sm text-blue-900">
              <strong>Let op:</strong> Deze actie vereist een beveiligingscode om onbedoelde vergrendeling te voorkomen.
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleLockConfirmCancel}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleLockConfirmContinue}>
              Doorgaan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Code verificatie dialoog voor vergrendelen */}
      <AlertDialog open={lockCodeOpen} onOpenChange={setLockCodeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-blue-500" />
              Beveiligingscode invoeren
            </AlertDialogTitle>
            <AlertDialogDescription>
              Voer de beveiligingscode in om de dagstaat te vergrendelen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="lock-code">Beveiligingscode</Label>
              <Input
                id="lock-code"
                type="password"
                placeholder="Voer code in"
                value={lockCode}
                onChange={(e) => setLockCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleLockCodeSubmit();
                  }
                }}
                autoFocus
                className="text-lg h-12 text-center tracking-widest"
                maxLength={4}
              />
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
              <p className="text-xs text-blue-900">
                <strong>Tip:</strong> Neem contact op met je beheerder als je de code niet weet.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleLockCodeCancel}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleLockCodeSubmit}>
              Vergrendelen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default TimesheetList;
