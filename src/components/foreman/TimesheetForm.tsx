import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Send, Loader2, AlertTriangle, Check, Pencil } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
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

interface Location {
  id: string;
  name: string;
  project: { name: string; client: { name: string } };
}

interface Staff {
  id: string;
  full_name: string;
}

interface Function {
  id: string;
  code: string;
  label: string;
}

interface Machine {
  id: string;
  name: string;
  unit: string;
}

interface TimesheetEntry {
  staff_id: string;
  function_id: string;
  hours_decimal: number;
  break_minutes: number;
  notes: string;
  overtime_enabled?: boolean;
  overtime_day?: string;
  overtime_hours?: number;
  custom_staff_name?: string; // Voor handmatig ingevoerde namen
}

interface MachineUsage {
  machine_id: string;
  qty_hours: number;
  qty_days: number;
  notes: string;
  confirmed?: boolean;
}

const TimesheetForm = ({ timesheetId, onSuccess }: { timesheetId?: string | null; onSuccess: () => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingTimesheetId, setExistingTimesheetId] = useState<string | null>(null);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<TimesheetEntry[]>([
    { staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }
  ]);
  const [machineUsages, setMachineUsages] = useState<MachineUsage[]>([
    { machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }
  ]);

  const [locations, setLocations] = useState<Location[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [functions, setFunctions] = useState<Function[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);

  // State voor bevestigingsdialogen
  const [showEntryConfirm, setShowEntryConfirm] = useState(false);
  const [showEntrySuccess, setShowEntrySuccess] = useState(false);
  const [pendingEntryIndex, setPendingEntryIndex] = useState<number | null>(null);
  const [tempHours, setTempHours] = useState<number>(8);
  const [tempBreakMinutes, setTempBreakMinutes] = useState<number>(30);
  const [tempHoursConfirmed, setTempHoursConfirmed] = useState(false);
  const [tempBreakConfirmed, setTempBreakConfirmed] = useState(false);
  const [tempEntryNotes, setTempEntryNotes] = useState<string>('');
  const [tempMachines, setTempMachines] = useState<Array<{machine_id: string; qty_hours: number; qty_days: number}>>([]);
  const [tempMachinesEnabled, setTempMachinesEnabled] = useState<boolean>(false);
  const [tempMachineId, setTempMachineId] = useState<string>('');
  const [tempMachineHours, setTempMachineHours] = useState<number>(0);
  const [tempMachineDays, setTempMachineDays] = useState<number>(0);
  const [tempOvertimes, setTempOvertimes] = useState<Array<{day: string; hours: number}>>([]);
  const [tempOvertimeDay, setTempOvertimeDay] = useState<string>('');
  const [tempOvertimeHours, setTempOvertimeHours] = useState<number>(0);
  const [tempOvertimeEnabled, setTempOvertimeEnabled] = useState<boolean>(false);
  const [tempNotesEnabled, setTempNotesEnabled] = useState<boolean>(false);
  const [lastAddedStaffName, setLastAddedStaffName] = useState<string>('');
  const [showMachineConfirm, setShowMachineConfirm] = useState(false);
  const [showMachineSuccess, setShowMachineSuccess] = useState(false);
  const [showMachineAddConfirm, setShowMachineAddConfirm] = useState(false);
  const [pendingMachineIndex, setPendingMachineIndex] = useState<number | null>(null);
  const [showDeleteEntryConfirm, setShowDeleteEntryConfirm] = useState(false);
  const [pendingDeleteEntryIndex, setPendingDeleteEntryIndex] = useState<number | null>(null);
  const [showOvertimeAddConfirm, setShowOvertimeAddConfirm] = useState(false);
  const [showOvertimeSuccess, setShowOvertimeSuccess] = useState(false);
  const [showNewStaffDialog, setShowNewStaffDialog] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [isZZP, setIsZZP] = useState(false);
  const [zzpCompanyName, setZzpCompanyName] = useState('');
  const [zzpKvk, setZzpKvk] = useState('');
  const [zzpBtw, setZzpBtw] = useState('');
  const [savingNewStaff, setSavingNewStaff] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (timesheetId) {
      loadTimesheet(timesheetId);
    } else {
      // Probeer opgeslagen form data te laden uit localStorage
      const savedFormData = localStorage.getItem('timesheetFormData');
      if (savedFormData) {
        try {
          const parsedData = JSON.parse(savedFormData);
          setDate(parsedData.date || new Date().toISOString().split('T')[0]);
          setLocationId(parsedData.locationId || '');
          setNotes(parsedData.notes || '');
          setEntries(parsedData.entries || [{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
          setMachineUsages(parsedData.machineUsages || [{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);

          toast({
            title: 'Formulier hersteld',
            description: 'Je niet-opgeslagen wijzigingen zijn hersteld',
          });
        } catch (error) {
          console.error('Error loading saved form data:', error);
          // Reset form voor nieuwe dagstaat
          setExistingTimesheetId(null);
          setDate(new Date().toISOString().split('T')[0]);
          setLocationId('');
          setNotes('');
          setEntries([{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
          setMachineUsages([{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);
        }
      } else {
        // Reset form voor nieuwe dagstaat
        setExistingTimesheetId(null);
        setDate(new Date().toISOString().split('T')[0]);
        setLocationId('');
        setNotes('');
        setEntries([{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
        setMachineUsages([{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);
      }
    }
  }, [timesheetId]);

  // Auto-save form data to localStorage
  useEffect(() => {
    if (!timesheetId && !existingTimesheetId) {
      const formData = {
        date,
        locationId,
        notes,
        entries,
        machineUsages,
      };
      localStorage.setItem('timesheetFormData', JSON.stringify(formData));
    }
  }, [date, locationId, notes, entries, machineUsages, timesheetId, existingTimesheetId]);

  const fetchData = async () => {
    setLoading(true);
    let debugLog = '';
    try {
      // Check authentication status
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      debugLog += `🔐 Auth: ${!!session ? 'YES' : 'NO'} | User: ${session?.user?.email || 'None'}\n`;
      console.log('🔐 Auth Session:', {
        authenticated: !!session,
        user: session?.user?.email,
        error: sessionError
      });

      // Query staff WITHOUT active filter to see all records
      // Only select columns that are in the Supabase types
      const staffRes = await supabase
        .from('staff')
        .select('id, full_name, active')
        .order('full_name');

      debugLog += `🔍 Query Status: ${staffRes.status || 'unknown'}\n`;
      debugLog += `📊 Total Records: ${staffRes.data?.length || 0}\n`;
      if (staffRes.error) {
        debugLog += `❌ Error: ${staffRes.error.message}\n`;
      }

      console.log('🔍 RAW Staff Query Result:', {
        data: staffRes.data,
        error: staffRes.error,
        count: staffRes.data?.length,
        status: staffRes.status,
        errorDetails: staffRes.error?.message,
        errorHint: staffRes.error?.hint
      });

      // Fetch other data
      const [locationsRes, functionsRes, machinesRes] = await Promise.all([
        supabase.from('locations').select('id, name, project:projects(name, client:clients(name))').eq('active', true),
        supabase.from('functions').select('id, code, label'),
        supabase.from('machines').select('id, name, unit').eq('active', true),
      ]);

      if (locationsRes.data) setLocations(locationsRes.data as any);

      if (staffRes.data) {
        // Filter active staff in frontend
        const activeStaff = staffRes.data.filter((s: any) => s.active === true);
        debugLog += `✅ Active Staff: ${activeStaff.length}\n`;
        debugLog += `📋 Names: ${activeStaff.map(s => s.full_name).join(', ')}\n`;

        console.log('✅ All Staff Count:', staffRes.data.length);
        console.log('✅ Active Staff Count:', activeStaff.length);
        console.log('📋 All Staff:', staffRes.data);
        console.log('📋 Active Staff:', activeStaff);

        // Check for duplicates
        const names = activeStaff.map(s => s.full_name);
        const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
        if (duplicates.length > 0) {
          console.warn('⚠️ Duplicate staff names found:', duplicates);
          debugLog += `⚠️ Duplicates: ${duplicates.join(', ')}\n`;
        }

        setStaff(activeStaff);
      } else if (staffRes.error) {
        console.error('❌ Staff Query Error:', staffRes.error);
        toast({
          title: 'RLS Policy Error',
          description: `Kon medewerkers niet laden: ${staffRes.error.message}`,
          variant: 'destructive',
        });
      }

      if (functionsRes.data) setFunctions(functionsRes.data);
      if (machinesRes.data) setMachines(machinesRes.data);

      setDebugInfo(debugLog);
    } catch (error) {
      console.error('❌ Fatal Error fetching data:', error);
      debugLog += `💥 Fatal Error: ${error}\n`;
      setDebugInfo(debugLog);
      toast({
        title: 'Fout bij laden',
        description: 'Kon gegevens niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewStaff = async () => {
    if (!newStaffName.trim()) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal een naam in',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewStaff(true);
    try {
      const { data, error } = await supabase
        .from('staff')
        .insert({
          full_name: newStaffName.trim(),
          phone: newStaffPhone.trim() || null,
          email: newStaffEmail.trim() || null,
          is_zzp: isZZP,
          zzp_company_name: isZZP ? zzpCompanyName.trim() || null : null,
          zzp_kvk: isZZP ? zzpKvk.trim() || null : null,
          zzp_btw: isZZP ? zzpBtw.trim() || null : null,
          active: true,
        })
        .select()
        .single();

      if (error) throw error;

      // Voeg nieuwe medewerker toe aan de lijst
      setStaff([...staff, { id: data.id, full_name: data.full_name }]);

      // Reset formulier
      setNewStaffName('');
      setNewStaffPhone('');
      setNewStaffEmail('');
      setIsZZP(false);
      setZzpCompanyName('');
      setZzpKvk('');
      setZzpBtw('');
      setShowNewStaffDialog(false);

      toast({
        title: 'Medewerker toegevoegd',
        description: `${data.full_name} is toegevoegd aan de lijst`,
      });
    } catch (error: any) {
      console.error('Error creating staff:', error);
      toast({
        title: 'Fout bij toevoegen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSavingNewStaff(false);
    }
  };

  const loadTimesheet = async (id: string) => {
    setLoading(true);
    try {
      // Fetch timesheet
      const { data: timesheet, error: timesheetError } = await supabase
        .from('timesheets')
        .select('*')
        .eq('id', id)
        .single();

      if (timesheetError) throw timesheetError;

      // Fetch entries
      const { data: entriesData, error: entriesError } = await supabase
        .from('timesheet_entries')
        .select('*')
        .eq('timesheet_id', id);

      if (entriesError) throw entriesError;

      // Fetch machine usages
      const { data: machinesData, error: machinesError } = await supabase
        .from('machine_usage')
        .select('*')
        .eq('timesheet_id', id);

      if (machinesError) throw machinesError;

      // Set form data
      setExistingTimesheetId(id);
      setDate(timesheet.date);
      setLocationId(timesheet.location_id);
      setNotes(timesheet.notes || '');
      setEntries(entriesData.map(e => ({
        staff_id: e.staff_id,
        function_id: e.function_id,
        hours_decimal: e.hours_decimal,
        break_minutes: e.break_minutes,
        notes: e.notes || '',
        overtime_enabled: e.overtime_enabled || false,
        overtime_day: e.overtime_day || '',
        overtime_hours: e.overtime_hours || 0,
      })));
      setMachineUsages(machinesData.map(m => ({
        machine_id: m.machine_id,
        qty_hours: m.qty_hours || 0,
        qty_days: m.qty_days || 0,
        notes: m.notes || '',
        confirmed: false,
      })));

      toast({
        title: 'Dagstaat geladen',
        description: 'Je kunt nu wijzigingen aanbrengen',
      });
    } catch (error: any) {
      console.error('Error loading timesheet:', error);
      toast({
        title: 'Fout bij laden',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addEntry = () => {
    setEntries([...entries, {
      staff_id: '',
      function_id: '',
      hours_decimal: 8,
      break_minutes: 30,
      notes: '',
      overtime_enabled: false,
      overtime_day: '',
      overtime_hours: 0,
    }]);
  };

  const updateEntry = (index: number, field: keyof TimesheetEntry, value: any) => {
    const newEntries = [...entries];
    const oldEntry = { ...newEntries[index] };
    newEntries[index] = { ...newEntries[index], [field]: value };

    // Check of naam en functie al eerder waren geselecteerd
    const wasComplete = oldEntry.staff_id && oldEntry.function_id;

    // Check of naam en functie NU zijn geselecteerd
    const entry = newEntries[index];
    const isNowComplete = entry.staff_id && entry.function_id;

    // Als naam en functie net compleet zijn, toon popup om uren in te vullen
    if (isNowComplete && !wasComplete && !showEntryConfirm) {
      setPendingEntryIndex(index);
      setTempHours(entry.hours_decimal);
      setTempBreakMinutes(entry.break_minutes);
      setTempHoursConfirmed(false);
      setTempBreakConfirmed(false);
      setTempEntryNotes(entry.notes);
      setTempMachines([]);
      setTempOvertimes([]);
      setTempOvertimeDay('');
      setTempOvertimeHours(0);
      setTempOvertimeEnabled(false);
      setEntries(newEntries);
      setShowEntryConfirm(true);
      return;
    }

    setEntries(newEntries);
  };

  const confirmEntry = () => {
    // Validatie: controleer of uren zijn ingevuld
    if (tempHours <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul het aantal uren in en klik op "Aantal uren toevoegen"',
        variant: 'destructive',
      });
      return;
    }

    if (pendingEntryIndex !== null) {
      const newEntries = [...entries];
      newEntries[pendingEntryIndex].hours_decimal = tempHours;
      newEntries[pendingEntryIndex].break_minutes = tempBreakMinutes;
      newEntries[pendingEntryIndex].notes = tempEntryNotes;

      // Voor nu: sla eerste overtime op in entry voor backwards compatibility
      const firstOvertime = tempOvertimes[0];
      newEntries[pendingEntryIndex].overtime_enabled = tempOvertimes.length > 0;
      newEntries[pendingEntryIndex].overtime_day = firstOvertime?.day || '';
      newEntries[pendingEntryIndex].overtime_hours = firstOvertime?.hours || 0;
      setEntries(newEntries);

      // Voeg machines toe aan machineUsages lijst
      if (tempMachines.length > 0) {
        const newMachines = tempMachines.map(m => ({
          ...m,
          notes: '',
        }));
        setMachineUsages([...machineUsages, ...newMachines]);
      }

      // Bewaar naam voor success scherm
      const staffName = staff.find(s => s.id === newEntries[pendingEntryIndex].staff_id)?.full_name || '';
      setLastAddedStaffName(staffName);
    }

    // Toon success scherm
    setShowEntryConfirm(false);
    setShowEntrySuccess(true);
  };

  const handleAddAnother = () => {
    setShowEntrySuccess(false);
    setPendingEntryIndex(null);
    setTempEntryNotes('');
    setTempMachines([]);
    setTempOvertimes([]);
    setTempOvertimeDay('');
    setTempOvertimeHours(0);
    setTempOvertimeEnabled(false);
    setTempHoursConfirmed(false);
    setTempBreakConfirmed(false);
    setLastAddedStaffName('');

    // Voeg direct een nieuwe lege entry toe
    addEntry();

    toast({
      title: 'Klaar voor volgende medewerker',
      description: 'Selecteer een medewerker en functie',
    });
  };

  const handleFinishAdding = () => {
    setShowEntrySuccess(false);
    setPendingEntryIndex(null);
    setTempEntryNotes('');
    setTempMachines([]);
    setTempOvertimes([]);
    setTempOvertimeDay('');
    setTempOvertimeHours(0);
    setTempOvertimeEnabled(false);
    setTempHoursConfirmed(false);
    setTempBreakConfirmed(false);
    setLastAddedStaffName('');

    toast({
      title: 'Medewerker(s) toegevoegd',
      description: 'Je kunt nu de dagstaat opslaan of indienen',
    });
  };

  const cancelEntry = () => {
    if (pendingEntryIndex !== null) {
      const newEntries = [...entries];
      newEntries[pendingEntryIndex] = {
        staff_id: '',
        function_id: '',
        hours_decimal: 8,
        break_minutes: 30,
        notes: '',
        };
      setEntries(newEntries);
    }
    setShowEntryConfirm(false);
    setPendingEntryIndex(null);
    setTempEntryNotes('');
    setTempMachines([]);
    setTempOvertimes([]);
    setTempOvertimeDay('');
    setTempOvertimeHours(0);
    setTempOvertimeEnabled(false);
    setTempHoursConfirmed(false);
    setTempBreakConfirmed(false);
  };

  const promptDeleteEntry = (index: number) => {
    setPendingDeleteEntryIndex(index);
    setShowDeleteEntryConfirm(true);
  };

  const confirmDeleteEntry = () => {
    if (pendingDeleteEntryIndex === null) return;

    const newEntries = entries.filter((_, i) => i !== pendingDeleteEntryIndex);

    // Zorg ervoor dat er altijd minimaal één lege entry overblijft
    if (newEntries.length === 0) {
      setEntries([{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
    } else {
      setEntries(newEntries);
    }

    setShowDeleteEntryConfirm(false);
    setPendingDeleteEntryIndex(null);

    toast({
      title: 'Medewerker verwijderd',
      description: 'De medewerker is verwijderd van de dagstaat',
    });
  };

  const cancelDeleteEntry = () => {
    setShowDeleteEntryConfirm(false);
    setPendingDeleteEntryIndex(null);
  };

  const addTempOvertime = () => {
    if (!tempOvertimeDay) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een dag',
        variant: 'destructive',
      });
      return;
    }

    if (tempOvertimeHours <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul het aantal overuren in',
        variant: 'destructive',
      });
      return;
    }

    setShowOvertimeAddConfirm(true);
  };

  const confirmAddTempOvertime = () => {
    setTempOvertimes([...tempOvertimes, {
      day: tempOvertimeDay,
      hours: tempOvertimeHours
    }]);

    // Reset velden
    setTempOvertimeDay('');
    setTempOvertimeHours(0);

    setShowOvertimeAddConfirm(false);
    setShowOvertimeSuccess(true);
  };

  const cancelAddTempOvertime = () => {
    setShowOvertimeAddConfirm(false);
  };

  const removeTempOvertime = (index: number) => {
    setTempOvertimes(tempOvertimes.filter((_, i) => i !== index));
  };

  const addTempMachine = () => {
    if (!tempMachineId) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een machine',
        variant: 'destructive',
      });
      return;
    }

    if (tempMachineHours <= 0 && tempMachineDays <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal het aantal uren of dagen in',
        variant: 'destructive',
      });
      return;
    }

    setShowMachineAddConfirm(true);
  };

  const confirmAddTempMachine = () => {
    setTempMachines([...tempMachines, {
      machine_id: tempMachineId,
      qty_hours: tempMachineHours,
      qty_days: tempMachineDays
    }]);

    // Reset velden
    setTempMachineId('');
    setTempMachineHours(0);
    setTempMachineDays(0);

    setShowMachineAddConfirm(false);
    setShowMachineSuccess(true);
  };

  const cancelAddTempMachine = () => {
    setShowMachineAddConfirm(false);
  };

  const removeTempMachine = (index: number) => {
    setTempMachines(tempMachines.filter((_, i) => i !== index));
  };

  const addMachineUsage = () => {
    setMachineUsages([...machineUsages, { machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);
  };

  const updateMachineUsage = (index: number, field: keyof MachineUsage, value: any) => {
    const newUsages = [...machineUsages];
    newUsages[index] = { ...newUsages[index], [field]: value };
    setMachineUsages(newUsages);
  };

  const confirmMachineUsagePrompt = (index: number) => {
    const usage = machineUsages[index];

    // Valideer of alle velden zijn ingevuld
    if (!usage.machine_id) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een machine',
        variant: 'destructive',
      });
      return;
    }

    if (usage.qty_hours <= 0 && usage.qty_days <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal het aantal uren of dagen in',
        variant: 'destructive',
      });
      return;
    }

    setPendingMachineIndex(index);
    setShowMachineConfirm(true);
  };

  const confirmMachineUsage = () => {
    // Bevestig de wijziging en markeer als bevestigd
    if (pendingMachineIndex !== null) {
      const newUsages = [...machineUsages];
      newUsages[pendingMachineIndex].confirmed = true;
      setMachineUsages(newUsages);
    }
    setShowMachineConfirm(false);
    setPendingMachineIndex(null);
    setShowMachineSuccess(true);
  };

  const editMachineUsage = (index: number) => {
    // Zet bevestigingsstatus terug zodat gebruiker kan aanpassen
    const newUsages = [...machineUsages];
    newUsages[index].confirmed = false;
    setMachineUsages(newUsages);
    toast({
      title: 'Machine aanpassen',
      description: 'Je kunt nu de gegevens aanpassen en opnieuw bevestigen',
    });
  };

  const cancelMachineUsage = () => {
    // Annuleer en reset de machine usage
    if (pendingMachineIndex !== null) {
      const newUsages = [...machineUsages];
      newUsages[pendingMachineIndex] = { machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false };
      setMachineUsages(newUsages);
    }
    setShowMachineConfirm(false);
    setPendingMachineIndex(null);
  };

  const removeMachineUsage = (index: number) => {
    setMachineUsages(machineUsages.filter((_, i) => i !== index));
  };

  const getOvertimePercentage = (day: string): number => {
    switch (day) {
      case 'MONDAY':
      case 'TUESDAY':
      case 'WEDNESDAY':
      case 'THURSDAY':
      case 'FRIDAY':
        return 25;
      case 'SATURDAY':
        return 50;
      case 'SUNDAY':
        return 100;
      default:
        return 0;
    }
  };

  const getDayLabel = (day: string): string => {
    const labels: Record<string, string> = {
      'MONDAY': 'Maandag (+25%)',
      'TUESDAY': 'Dinsdag (+25%)',
      'WEDNESDAY': 'Woensdag (+25%)',
      'THURSDAY': 'Donderdag (+25%)',
      'FRIDAY': 'Vrijdag (+25%)',
      'SATURDAY': 'Zaterdag (+50%)',
      'SUNDAY': 'Zondag (+100%)'
    };
    return labels[day] || day;
  };

  const validateForm = () => {
    if (!locationId) {
      toast({
        title: '⚠️ Locatie ontbreekt',
        description: 'Selecteer eerst een locatie voordat je de dagstaat kunt opslaan of indienen. Je ingevoerde gegevens blijven bewaard.',
        variant: 'destructive',
        duration: 5000,
      });
      // Scroll naar locatie veld
      document.getElementById('location')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (entries.length === 0) {
      toast({ title: 'Validatiefout', description: 'Voeg minimaal één medewerker toe', variant: 'destructive' });
      return false;
    }
    for (const entry of entries) {
      if (!entry.staff_id || !entry.function_id || entry.hours_decimal <= 0) {
        toast({ title: 'Validatiefout', description: 'Vul alle velden in voor medewerkers', variant: 'destructive' });
        return false;
      }
    }
    return true;
  };

  const handleSave = async (submit: boolean) => {
    if (!validateForm() || !user) return;

    setSaving(true);
    try {
      let timesheet;

      if (existingTimesheetId) {
        // Update existing timesheet
        const { data, error: timesheetError } = await supabase
          .from('timesheets')
          .update({
            date,
            location_id: locationId,
            status: submit ? 'SUBMITTED' : 'DRAFT',
            notes,
            submitted_at: submit ? new Date().toISOString() : null,
          })
          .eq('id', existingTimesheetId)
          .select()
          .single();

        if (timesheetError) throw timesheetError;
        timesheet = data;
      } else {
        // Create new timesheet
        const { data, error: timesheetError } = await supabase
          .from('timesheets')
          .insert({
            date,
            location_id: locationId,
            foreman_id: user.id,
            status: submit ? 'SUBMITTED' : 'DRAFT',
            notes,
            submitted_at: submit ? new Date().toISOString() : null,
          })
          .select()
          .single();

        if (timesheetError) throw timesheetError;
        timesheet = data;
      }

      // Delete existing entries and usages
      await supabase.from('timesheet_entries').delete().eq('timesheet_id', timesheet.id);
      await supabase.from('machine_usage').delete().eq('timesheet_id', timesheet.id);

      // Insert new entries
      if (entries.length > 0) {
        const { error: entriesError } = await supabase
          .from('timesheet_entries')
          .insert(entries.map(e => ({ ...e, timesheet_id: timesheet.id })));
        if (entriesError) throw entriesError;
      }

      // Insert machine usages
      if (machineUsages.length > 0) {
        const { error: machinesError } = await supabase
          .from('machine_usage')
          .insert(machineUsages.map(m => ({
            machine_id: m.machine_id,
            qty_hours: m.qty_hours,
            qty_days: m.qty_days,
            notes: m.notes,
            timesheet_id: timesheet.id
          })));
        if (machinesError) throw machinesError;
      }

      toast({
        title: submit ? 'Dagstaat ingediend' : 'Dagstaat opgeslagen',
        description: submit ? 'De dagstaat is succesvol ingediend' : 'De dagstaat is opgeslagen als concept',
      });

      // Clear localStorage en reset form
      localStorage.removeItem('timesheetFormData');
      setDate(new Date().toISOString().split('T')[0]);
      setLocationId('');
      setNotes('');
      setEntries([{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
      setMachineUsages([{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);

      onSuccess();
    } catch (error: any) {
      console.error('Error saving timesheet:', error);
      toast({
        title: 'Fout bij opslaan',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const clearSavedData = () => {
    localStorage.removeItem('timesheetFormData');
    setDate(new Date().toISOString().split('T')[0]);
    setLocationId('');
    setNotes('');
    setEntries([{ staff_id: '', function_id: '', hours_decimal: 0, break_minutes: 0, notes: '' }]);
    setMachineUsages([{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);
    toast({
      title: 'Formulier gewist',
      description: 'Je kunt nu opnieuw beginnen',
    });
  };

  return (
    <div className="space-y-6">
      {/* DEBUG PANEL - Shows staff query info */}
      {debugInfo && (
        <Card className="p-4 bg-blue-50 border-blue-300">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">🔍 Debug Info (Staff Query)</h4>
              <pre className="text-xs text-blue-800 whitespace-pre-wrap font-mono">{debugInfo}</pre>
              <p className="text-xs text-blue-600 mt-2">
                Verwacht: 13 actieve medewerkers | Ontvangen: {staff.length} medewerkers
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDebugInfo('')}
              className="text-blue-600"
            >
              ✕
            </Button>
          </div>
        </Card>
      )}

      {localStorage.getItem('timesheetFormData') && !timesheetId && !existingTimesheetId && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-amber-900">Niet-opgeslagen gegevens</p>
            <p className="text-sm text-amber-700 mt-1">
              Je formulier wordt automatisch opgeslagen terwijl je typt. Vergeet niet om op te slaan of in te dienen wanneer je klaar bent.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearSavedData}
            className="text-amber-700 hover:text-amber-900"
          >
            Opnieuw beginnen
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date" className="text-blue-600 font-semibold">Datum</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="border-blue-300 focus:border-blue-500"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location" className="text-blue-600 font-semibold">
            Locatie <span className="text-red-500">*</span>
          </Label>
          <Select value={locationId} onValueChange={setLocationId}>
            <SelectTrigger id="location" className={`border-blue-300 focus:border-blue-500 ${!locationId ? 'border-red-300' : ''}`}>
              <SelectValue placeholder="Selecteer locatie (verplicht)" />
            </SelectTrigger>
            <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
              {locations.map((loc) => (
                <SelectItem key={loc.id} value={loc.id}>
                  {loc.project.client.name} - {loc.project.name} - {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!locationId && (
            <p className="text-sm text-red-500">⚠️ Locatie is verplicht</p>
          )}
        </div>
      </div>

      <Separator />

      <Card className="p-6 border border-blue-300">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-semibold">Medewerkers ({entries.length})</h3>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={addEntry}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Medewerker toevoegen
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Voeg meerdere medewerkers toe door op "Medewerker toevoegen" te klikken
          </p>
        </div>

        <div className="space-y-3">
          {entries.map((entry, index) => (
            <Card key={index} className="p-4 relative">
              <div className="absolute top-2 left-2 bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">
                {index + 1}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-8">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Medewerker</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowNewStaffDialog(true)}
                      className="h-7 text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Nieuwe medewerker
                    </Button>
                  </div>
                  <Select
                    value={entry.staff_id}
                    onValueChange={(value) => updateEntry(index, 'staff_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecteer medewerker" />
                    </SelectTrigger>
                    <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                      {staff.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Functie</Label>
                  <div className="flex gap-2">
                    <Select
                      value={entry.function_id}
                      onValueChange={(value) => updateEntry(index, 'function_id', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                        {functions.map((f) => (
                          <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => promptDeleteEntry(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <Separator />

      <Card className="p-6 border border-blue-300">
        <div className="mb-4">
          <h3 className="text-base font-semibold">Materieel</h3>
        </div>

        <div className="space-y-3">
          {machineUsages.map((usage, index) => (
            <Card key={index} className="p-4">
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label>Machine</Label>
                    <Select
                      value={usage.machine_id}
                      onValueChange={(value) => updateMachineUsage(index, 'machine_id', value)}
                      disabled={usage.confirmed}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                        {machines.map((m) => (
                          <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Uren</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      value={usage.qty_hours}
                      onChange={(e) => updateMachineUsage(index, 'qty_hours', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      disabled={usage.confirmed}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Dagen (8 uur)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      value={usage.qty_days}
                      onChange={(e) => updateMachineUsage(index, 'qty_days', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      disabled={usage.confirmed}
                    />
                  </div>
                </div>
                {(usage.machine_id && (usage.qty_hours > 0 || usage.qty_days > 0)) && (
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeMachineUsage(index)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Verwijderen
                    </Button>
                    {usage.confirmed ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => editMachineUsage(index)}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Aanpassen
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => confirmMachineUsagePrompt(index)}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Bevestigen
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <div className="space-y-2">
        <Label htmlFor="notes">Opmerkingen</Label>
        <Textarea
          id="notes"
          placeholder="Bijzonderheden van de dag..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => handleSave(false)}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Opslaan als concept
        </Button>
        <Button
          type="button"
          onClick={() => handleSave(true)}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Send className="mr-2 h-4 w-4" />
          Indienen
        </Button>
      </div>

      {/* Bevestigingsdialoog voor medewerker toevoegen */}
      <AlertDialog open={showEntryConfirm} onOpenChange={setShowEntryConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Medewerker toevoegen bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vul het aantal uren in en bevestig de gegevens:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingEntryIndex !== null && entries[pendingEntryIndex] && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold">Medewerker:</span>
                  <span>
                    {staff.find(s => s.id === entries[pendingEntryIndex].staff_id)?.full_name || 'Onbekend'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Functie:</span>
                  <span>
                    {functions.find(f => f.id === entries[pendingEntryIndex].function_id)?.label || 'Onbekend'}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="font-semibold">Aantal uren</Label>
                {tempHoursConfirmed ? (
                  <Card className="p-3 bg-green-50 border-green-200">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-green-600" />
                          <span className="font-medium">Uren:</span>
                          <span className="font-semibold">{tempHours} uur</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8"
                        onClick={() => setTempHoursConfirmed(false)}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Aanpassen
                      </Button>
                    </div>
                  </Card>
                ) : (
                  <div className="space-y-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <Input
                      id="hours-input"
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={tempHours}
                      onChange={(e) => setTempHours(parseFloat(e.target.value) || 0)}
                      autoFocus
                      placeholder="Bijv. 8"
                      className="text-lg h-12"
                    />
                    {tempHours > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setTempHoursConfirmed(true);
                          toast({ title: 'Uren bevestigd', description: `${tempHours} uur toegevoegd` });
                        }}
                        className="w-full"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Aantal uren toevoegen
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label className="font-semibold">Pauze (minuten)</Label>
                {tempBreakConfirmed ? (
                  <Card className="p-3 bg-green-50 border-green-200">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-green-600" />
                          <span className="font-medium">Pauze:</span>
                          <span className="font-semibold">{tempBreakMinutes} minuten</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8"
                        onClick={() => setTempBreakConfirmed(false)}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Aanpassen
                      </Button>
                    </div>
                  </Card>
                ) : (
                  <div className="space-y-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <Input
                      id="break-input"
                      type="number"
                      step="15"
                      min="0"
                      max="120"
                      value={tempBreakMinutes}
                      onChange={(e) => setTempBreakMinutes(parseFloat(e.target.value) || 0)}
                      placeholder="Bijv. 30"
                      className="text-lg h-12"
                    />
                    {tempBreakMinutes > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setTempBreakConfirmed(true);
                          toast({ title: 'Pauze bevestigd', description: `${tempBreakMinutes} minuten toegevoegd` });
                        }}
                        className="w-full"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Pauze toevoegen
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="overtime-enable"
                    checked={tempOvertimeEnabled}
                    onCheckedChange={(checked) => {
                      setTempOvertimeEnabled(!!checked);
                      if (!checked) {
                        setTempOvertimes([]);
                        setTempOvertimeDay('');
                        setTempOvertimeHours(0);
                      }
                    }}
                  />
                  <Label htmlFor="overtime-enable" className="font-semibold cursor-pointer">
                    Overuren (optioneel)
                  </Label>
                </div>

                {tempOvertimes.length > 0 && (
                  <div className="space-y-2">
                    {tempOvertimes.map((overtime, idx) => (
                      <Card key={idx} className="p-3 bg-amber-50 border-amber-200">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-amber-600" />
                              <span className="font-medium">{getDayLabel(overtime.day)}</span>
                              <span className="text-sm text-muted-foreground">•</span>
                              <span className="font-semibold">{overtime.hours} uur</span>
                              <span className="text-sm text-muted-foreground">•</span>
                              <span className="text-sm">+{getOvertimePercentage(overtime.day)}%</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setTempOvertimeDay(overtime.day);
                                      setTempOvertimeHours(overtime.hours);
                                      setTempOvertimeEnabled(true);
                                      removeTempOvertime(idx);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Aanpassen</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => removeTempOvertime(idx)}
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
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {tempOvertimeEnabled && (
                  <div className="space-y-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="space-y-2">
                      <Label htmlFor="overtime-day">Dag</Label>
                      <Select value={tempOvertimeDay} onValueChange={setTempOvertimeDay}>
                        <SelectTrigger id="overtime-day">
                          <SelectValue placeholder="Selecteer dag" />
                        </SelectTrigger>
                        <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                          <SelectItem value="MONDAY">Maandag (+25%)</SelectItem>
                          <SelectItem value="TUESDAY">Dinsdag (+25%)</SelectItem>
                          <SelectItem value="WEDNESDAY">Woensdag (+25%)</SelectItem>
                          <SelectItem value="THURSDAY">Donderdag (+25%)</SelectItem>
                          <SelectItem value="FRIDAY">Vrijdag (+25%)</SelectItem>
                          <SelectItem value="SATURDAY">Zaterdag (+50%)</SelectItem>
                          <SelectItem value="SUNDAY">Zondag (+100%)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="overtime-hours">Aantal overuren</Label>
                      <Input
                        id="overtime-hours"
                        type="number"
                        step="0.5"
                        min="0"
                        max="24"
                        value={tempOvertimeHours}
                        onChange={(e) => setTempOvertimeHours(parseFloat(e.target.value) || 0)}
                        placeholder="0"
                      />
                    </div>

                    {tempOvertimeDay && tempOvertimeHours > 0 && (
                      <div className="text-sm text-amber-900 bg-amber-100 p-2 rounded">
                        <strong>Toeslag:</strong> {tempOvertimeHours} uur × +{getOvertimePercentage(tempOvertimeDay)}%
                      </div>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addTempOvertime}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Overuren toevoegen
                    </Button>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="machines-enable"
                    checked={tempMachinesEnabled}
                    onCheckedChange={(checked) => {
                      setTempMachinesEnabled(!!checked);
                      if (!checked) {
                        setTempMachines([]);
                        setTempMachineId('');
                        setTempMachineHours(0);
                        setTempMachineDays(0);
                      }
                    }}
                  />
                  <Label htmlFor="machines-enable" className="font-semibold cursor-pointer">
                    Machines/Materieel (optioneel)
                  </Label>
                </div>

                {tempMachines.length > 0 && (
                  <div className="space-y-2">
                    {tempMachines.map((machine, idx) => (
                      <Card key={idx} className="p-3 bg-amber-50 border-amber-200">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-amber-600" />
                              <span className="font-medium">
                                {machines.find(m => m.id === machine.machine_id)?.name || 'Onbekend'}
                              </span>
                              <span className="text-sm text-muted-foreground">•</span>
                              {machine.qty_hours > 0 && (
                                <span className="font-semibold">{machine.qty_hours} uur</span>
                              )}
                              {machine.qty_hours > 0 && machine.qty_days > 0 && (
                                <span className="text-sm text-muted-foreground">•</span>
                              )}
                              {machine.qty_days > 0 && (
                                <span className="font-semibold">{machine.qty_days} dagen</span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setTempMachineId(machine.machine_id);
                                      setTempMachineHours(machine.qty_hours);
                                      setTempMachineDays(machine.qty_days);
                                      setTempMachinesEnabled(true);
                                      removeTempMachine(idx);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Aanpassen</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => removeTempMachine(idx)}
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
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {tempMachinesEnabled && (
                  <div className="space-y-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="space-y-2">
                      <Label htmlFor="machine-select">Machine</Label>
                      <Select value={tempMachineId} onValueChange={setTempMachineId}>
                        <SelectTrigger id="machine-select">
                          <SelectValue placeholder="Selecteer machine" />
                        </SelectTrigger>
                        <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                          {machines.map((m) => (
                            <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-2">
                        <Label htmlFor="machine-hours">Uren</Label>
                        <Input
                          id="machine-hours"
                          type="number"
                          step="0.5"
                          min="0"
                          value={tempMachineHours}
                          onChange={(e) => setTempMachineHours(parseFloat(e.target.value) || 0)}
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="machine-days">Dagen (8 uur)</Label>
                        <Input
                          id="machine-days"
                          type="number"
                          step="0.5"
                          min="0"
                          value={tempMachineDays}
                          onChange={(e) => setTempMachineDays(parseFloat(e.target.value) || 0)}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addTempMachine}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Machine toevoegen
                    </Button>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="notes-enable"
                    checked={tempNotesEnabled}
                    onCheckedChange={(checked) => {
                      setTempNotesEnabled(!!checked);
                      if (!checked) {
                        setTempEntryNotes('');
                      }
                    }}
                  />
                  <Label htmlFor="notes-enable" className="font-semibold cursor-pointer">
                    Bijzonderheden (optioneel)
                  </Label>
                </div>

                {tempNotesEnabled && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <Textarea
                      id="entry-notes-input"
                      placeholder="Bijzonderheden voor deze medewerker..."
                      value={tempEntryNotes}
                      onChange={(e) => setTempEntryNotes(e.target.value)}
                      rows={2}
                      className="bg-white"
                    />
                  </div>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                <p className="text-sm text-amber-900">
                  Je wilt <strong>{staff.find(s => s.id === entries[pendingEntryIndex].staff_id)?.full_name}</strong> als <strong>{functions.find(f => f.id === entries[pendingEntryIndex].function_id)?.label}</strong> voor <strong>{tempHours} uur</strong> registreren
                  {tempOvertimes.length > 0 && <> met <strong>{tempOvertimes.length} overuren</strong></>}
                  {tempMachines.length > 0 && <> en <strong>{tempMachines.length} machine(s)</strong></>}. Is dit correct?
                </p>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelEntry}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmEntry} disabled={tempHours <= 0}>
              Bevestigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success scherm na medewerker toevoegen */}
      <AlertDialog open={showEntrySuccess} onOpenChange={setShowEntrySuccess}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-green-600">
              <Check className="h-6 w-6" />
              Medewerker succesvol toegevoegd!
            </AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{lastAddedStaffName}</strong> is toegevoegd aan de dagstaat
              {tempMachines.length > 0 && <> met <strong>{tempMachines.length} machine(s)</strong></>}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-green-900">Gegevens opgeslagen</p>
                  <p className="text-sm text-green-700 mt-1">
                    De medewerker en eventuele machines zijn tijdelijk opgeslagen.
                    Vergeet niet de dagstaat op te slaan of in te dienen.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              Wat wil je nu doen?
            </div>
          </div>

          <AlertDialogFooter className="flex-col sm:flex-col gap-2">
            <Button
              onClick={handleAddAnother}
              className="w-full"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Nog een medewerker toevoegen
            </Button>
            <Button
              onClick={handleFinishAdding}
              variant="outline"
              className="w-full"
              size="lg"
            >
              Klaar, terug naar dagstaten
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


      {/* Bevestigingsdialoog voor machine toevoegen */}
      <AlertDialog open={showMachineAddConfirm} onOpenChange={setShowMachineAddConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-600" />
              Machine/Materieel bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt om het volgende materieel toe te voegen:
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="font-semibold">Machine:</span>
              <span>{machines.find(m => m.id === tempMachineId)?.name || 'Onbekend'}</span>
            </div>
            {tempMachineHours > 0 && (
              <div className="flex justify-between">
                <span className="font-semibold">Uren:</span>
                <span>{tempMachineHours} uur</span>
              </div>
            )}
            {tempMachineDays > 0 && (
              <div className="flex justify-between">
                <span className="font-semibold">Dagen:</span>
                <span>{tempMachineDays} dagen</span>
              </div>
            )}
          </div>

          <AlertDialogDescription className="text-sm text-muted-foreground">
            Weet je zeker dat je dit materieel wilt toevoegen? Je kunt daarna nog meer materieel toevoegen.
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelAddTempMachine}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmAddTempMachine}>
              Bevestigen en toevoegen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bevestigingsdialoog voor machine toevoegen */}
      <AlertDialog open={showMachineConfirm} onOpenChange={setShowMachineConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Machine toevoegen bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt om het volgende materieel toe te voegen aan de dagstaat:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingMachineIndex !== null && machineUsages[pendingMachineIndex] && (
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Machine:</span>
                <span>
                  {machines.find(m => m.id === machineUsages[pendingMachineIndex].machine_id)?.name || 'Onbekend'}
                </span>
              </div>
              {machineUsages[pendingMachineIndex].qty_hours > 0 && (
                <div className="flex justify-between">
                  <span className="font-semibold">Aantal uren:</span>
                  <span>{machineUsages[pendingMachineIndex].qty_hours}</span>
                </div>
              )}
              {machineUsages[pendingMachineIndex].qty_days > 0 && (
                <div className="flex justify-between">
                  <span className="font-semibold">Aantal dagen:</span>
                  <span>{machineUsages[pendingMachineIndex].qty_days}</span>
                </div>
              )}
            </div>
          )}

          <AlertDialogDescription className="text-sm text-muted-foreground">
            Weet je zeker dat deze gegevens correct zijn?
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelMachineUsage}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmMachineUsage}>
              Bevestigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


      {/* Success scherm na machine toevoegen */}
      <AlertDialog open={showMachineSuccess} onOpenChange={setShowMachineSuccess}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-green-600">
              <Check className="h-6 w-6" />
              Machine succesvol toegevoegd!
            </AlertDialogTitle>
            <AlertDialogDescription>
              Het materieel is toegevoegd aan de dagstaat.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-green-900">Gegevens opgeslagen</p>
                  <p className="text-sm text-green-700 mt-1">
                    Het materieel is tijdelijk opgeslagen.
                    Vergeet niet de dagstaat op te slaan of in te dienen.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              Wat wil je nu doen?
            </div>
          </div>

          <AlertDialogFooter className="flex-col sm:flex-col gap-2">
            <Button
              onClick={() => {
                setShowMachineSuccess(false);
                setTempMachinesEnabled(true);
              }}
              className="w-full"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Nog meer machines/materieel toevoegen
            </Button>
            <Button
              onClick={() => {
                setShowMachineSuccess(false);
                setTempMachinesEnabled(false);
              }}
              variant="outline"
              className="w-full"
              size="lg"
            >
              Klaar, terug naar dagstaat
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Entry Confirmation Dialog */}
      <AlertDialog open={showDeleteEntryConfirm} onOpenChange={setShowDeleteEntryConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Medewerker verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je deze medewerker wilt verwijderen van de dagstaat?
              Deze actie kan niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDeleteEntry}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteEntry} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bevestigingsdialoog voor overuren toevoegen */}
      <AlertDialog open={showOvertimeAddConfirm} onOpenChange={setShowOvertimeAddConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-600" />
              Overuren bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt om de volgende overuren toe te voegen:
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="font-semibold">Dag:</span>
              <span>{getDayLabel(tempOvertimeDay)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Aantal overuren:</span>
              <span>{tempOvertimeHours} uur</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Toeslag:</span>
              <span>+{getOvertimePercentage(tempOvertimeDay)}%</span>
            </div>
          </div>

          <AlertDialogDescription className="text-sm text-muted-foreground">
            Weet je zeker dat je deze overuren wilt toevoegen? Je kunt daarna nog meer overuren toevoegen.
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelAddTempOvertime}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmAddTempOvertime}>
              Bevestigen en toevoegen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success scherm na overuren toevoegen */}
      <AlertDialog open={showOvertimeSuccess} onOpenChange={setShowOvertimeSuccess}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-green-600">
              <Check className="h-6 w-6" />
              Overuren succesvol toegevoegd!
            </AlertDialogTitle>
            <AlertDialogDescription>
              De overuren zijn toegevoegd aan deze medewerker.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-green-900">Gegevens opgeslagen</p>
                  <p className="text-sm text-green-700 mt-1">
                    De overuren zijn tijdelijk opgeslagen. Vergeet niet de dagstaat op te slaan of in te dienen.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Dag:</span>
                <span>{getDayLabel(tempOvertimeDay)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Aantal overuren:</span>
                <span>{tempOvertimeHours} uur</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Toeslag:</span>
                <span>+{getOvertimePercentage(tempOvertimeDay)}%</span>
              </div>
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Wat wil je nu doen?
          </div>

          <AlertDialogFooter className="flex-col sm:flex-col gap-2">
            <Button
              onClick={() => {
                setShowOvertimeSuccess(false);
                setTempOvertimeEnabled(true);
              }}
              className="w-full"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Nog meer overuren toevoegen
            </Button>
            <Button
              onClick={() => {
                setShowOvertimeSuccess(false);
                setTempOvertimeEnabled(false);
              }}
              variant="outline"
              className="w-full"
              size="lg"
            >
              Klaar, terug naar dagstaat
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Nieuwe medewerker toevoegen dialog */}
      <AlertDialog open={showNewStaffDialog} onOpenChange={setShowNewStaffDialog}>
        <AlertDialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              Nieuwe medewerker toevoegen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vul de gegevens in van de nieuwe medewerker. Alleen de naam is verplicht.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-staff-name">
                Naam <span className="text-red-500">*</span>
              </Label>
              <Input
                id="new-staff-name"
                placeholder="Volledige naam"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-staff-phone">Telefoonnummer (optioneel)</Label>
              <Input
                id="new-staff-phone"
                placeholder="06-12345678"
                value={newStaffPhone}
                onChange={(e) => setNewStaffPhone(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-staff-email">E-mailadres (optioneel)</Label>
              <Input
                id="new-staff-email"
                type="email"
                placeholder="naam@voorbeeld.nl"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
              />
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is-zzp"
                  checked={isZZP}
                  onCheckedChange={(checked) => {
                    setIsZZP(!!checked);
                    if (!checked) {
                      setZzpCompanyName('');
                      setZzpKvk('');
                      setZzpBtw('');
                    }
                  }}
                />
                <Label htmlFor="is-zzp" className="cursor-pointer">
                  Dit is een ZZP'er
                </Label>
              </div>

              {isZZP && (
                <div className="space-y-3 pl-6 border-l-2 border-blue-200">
                  <div className="space-y-2">
                    <Label htmlFor="zzp-company">Bedrijfsnaam</Label>
                    <Input
                      id="zzp-company"
                      placeholder="Bedrijfsnaam"
                      value={zzpCompanyName}
                      onChange={(e) => setZzpCompanyName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="zzp-kvk">KVK nummer</Label>
                    <Input
                      id="zzp-kvk"
                      placeholder="12345678"
                      value={zzpKvk}
                      onChange={(e) => setZzpKvk(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="zzp-btw">BTW nummer</Label>
                    <Input
                      id="zzp-btw"
                      placeholder="NL123456789B01"
                      value={zzpBtw}
                      onChange={(e) => setZzpBtw(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setNewStaffName('');
                setNewStaffPhone('');
                setNewStaffEmail('');
                setIsZZP(false);
                setZzpCompanyName('');
                setZzpKvk('');
                setZzpBtw('');
              }}
            >
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCreateNewStaff}
              disabled={!newStaffName.trim() || savingNewStaff}
            >
              {savingNewStaff && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Toevoegen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TimesheetForm;
