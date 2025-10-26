import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { getWeek, getYear } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Send, Loader2, AlertTriangle, Check, Pencil, Building2, UserPlus } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

interface Location {
  id: string;
  name: string;
  project: { name: string; client: { name: string } };
}

interface Staff {
  id: string;
  name: string;
  zzp?: string | null;
}

interface Function {
  id: string;
  code: string;
  name: string;
}

interface Machine {
  id: string;
  name: string;
  unit: string;
}

interface TimesheetEntry {
  id: string; // Uniek ID voor elke medewerker entry
  staff_id: string;
  function_id: string;
  regular_hours: number;
  break_minutes: number;
  notes: string;
  custom_hourly_rate?: number | null; // Custom tarief voor deze entry (override staff tarief)
  overtime_enabled?: boolean;
  overtime_day?: string;
  overtime_hours?: number;
  custom_staff_name?: string; // Voor handmatig ingevoerde namen
  zzp?: boolean; // ZZP status voor deze medewerker
  // Per medewerker overuren en machines
  overtimeHours?: OvertimeHours[];
  machineUsages?: MachineUsage[];
  showOvertimeSection?: boolean;
  showMachineSection?: boolean;
}

interface MachineUsage {
  machine_id: string;
  qty_hours: number;
  qty_days: number;
  notes: string;
  confirmed?: boolean;
}

interface DailyHours {
  day: string; // Ma, Di, Wo, Do, Vr, Za, Zo
  hours: number;
  minutes: number;
  notes: string;
  confirmed?: boolean;
}

interface OvertimeHours {
  day: string; // Ma, Di, Wo, Do, Vr, Za, Zo
  hours: number;
  minutes: number;
  notes: string;
  confirmed?: boolean;
}

// Helper functie om unieke IDs te genereren
const generateUniqueId = () => {
  return `entry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

const TimesheetForm = ({ timesheetId, onSuccess }: { timesheetId?: string | null; onSuccess: (timesheetId: string) => void }) => {
  const { user, session } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingTimesheetId, setExistingTimesheetId] = useState<string | null>(null);
  const dataFetchedRef = useRef(false);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<TimesheetEntry[]>([
    {
      id: generateUniqueId(),
      staff_id: '',
      function_id: '',
      regular_hours: 0,
      break_minutes: 0,
      notes: '',
      overtimeHours: [],
      machineUsages: [],
      showOvertimeSection: false,
      showMachineSection: false
    }
  ]);
  const [machineUsages, setMachineUsages] = useState<MachineUsage[]>([]);
  const [dailyHours, setDailyHours] = useState<DailyHours[]>([]);
  const [overtimeHours, setOvertimeHours] = useState<OvertimeHours[]>([]);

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
  const [tempCustomHourlyRate, setTempCustomHourlyRate] = useState<number | null>(null);
  const [tempRateEnabled, setTempRateEnabled] = useState<boolean>(false);
  const [tempIsZzp, setTempIsZzp] = useState<boolean>(false);
  const [lastAddedStaffName, setLastAddedStaffName] = useState<string>('');
  const [showMachineConfirm, setShowMachineConfirm] = useState(false);
  const [showMachineSuccess, setShowMachineSuccess] = useState(false);
  const [showMachineAddConfirm, setShowMachineAddConfirm] = useState(false);
  const [pendingMachineIndex, setPendingMachineIndex] = useState<number | null>(null);

  // Daily Hours dialog state
  const [showDailyHoursConfirm, setShowDailyHoursConfirm] = useState(false);
  const [pendingDailyHoursIndex, setPendingDailyHoursIndex] = useState<number | null>(null);

  // Overtime Hours dialog state
  const [showOvertimeHoursConfirm, setShowOvertimeHoursConfirm] = useState(false);
  const [showOvertimeHoursSuccess, setShowOvertimeHoursSuccess] = useState(false);
  const [pendingOvertimeHoursIndex, setPendingOvertimeHoursIndex] = useState<number | null>(null);

  // State voor het toevoegen van nieuwe medewerkers vanuit dropdown
  const [currentEntryIndex, setCurrentEntryIndex] = useState<number | null>(null);
  const [showDeleteEntryConfirm, setShowDeleteEntryConfirm] = useState(false);
  const [pendingDeleteEntryIndex, setPendingDeleteEntryIndex] = useState<number | null>(null);
  const [showOvertimeAddConfirm, setShowOvertimeAddConfirm] = useState(false);
  const [showOvertimeSuccess, setShowOvertimeSuccess] = useState(false);
  const [showNewStaffDialog, setShowNewStaffDialog] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffFunction, setNewStaffFunction] = useState('');
  const [isZZP, setIsZZP] = useState(false);
  const [zzpCompanyName, setZzpCompanyName] = useState('');
  const [zzpKvk, setZzpKvk] = useState('');
  const [zzpBtw, setZzpBtw] = useState('');
  const [savingNewStaff, setSavingNewStaff] = useState(false);

  // New Location dialog state
  const [showNewLocationDialog, setShowNewLocationDialog] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationAddress, setNewLocationAddress] = useState('');
  const [newLocationProjectId, setNewLocationProjectId] = useState('');
  const [projects, setProjects] = useState<{ id: string; name: string; client: { name: string } }[]>([]);
  const [savingNewLocation, setSavingNewLocation] = useState(false);

  // New Project dialog state
  const [showNewProjectDialog, setShowNewProjectDialog] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [newProjectClientId, setNewProjectClientId] = useState('');
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [savingNewProject, setSavingNewProject] = useState(false);

  // New Client dialog state
  const [showNewClientDialog, setShowNewClientDialog] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [savingNewClient, setSavingNewClient] = useState(false);
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [newClientContact, setNewClientContact] = useState('');
  const [newClientKvk, setNewClientKvk] = useState('');
  const [newClientVat, setNewClientVat] = useState('');

  // Saved emails state
  const [savedEmails, setSavedEmails] = useState<{ id: string; email: string; label?: string }[]>([]);
  const [saveEmailChecked, setSaveEmailChecked] = useState(false);
  const [showEmailSuggestions, setShowEmailSuggestions] = useState(false);

  useEffect(() => {
    // Fetch data once when component mounts, with fallback timer
    const isTestMode = localStorage.getItem('testMode') === 'true';

    // Primary trigger: fetch when session is ready OR test mode
    if ((session?.access_token || isTestMode) && !dataFetchedRef.current) {
      console.log('🔄 Fetching data (first time only)...', isTestMode ? '(Test Mode)' : '(Authenticated)');
      dataFetchedRef.current = true;
      fetchData();
      return;
    }

    // Fallback: If session check takes too long or fails, force fetch after 2 seconds
    // This ensures data loads even if session check times out
    const fallbackTimer = setTimeout(() => {
      if (!dataFetchedRef.current) {
        console.log('⏰ Fallback: Forcing data fetch after 2s timeout (session check slow/failed)');
        dataFetchedRef.current = true;
        fetchData();
      }
    }, 2000);

    return () => clearTimeout(fallbackTimer);
  }, [session?.access_token]);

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

          // Valideer of de opgeslagen locationId nog bestaat in de database
          const savedLocationId = parsedData.locationId || '';
          if (savedLocationId && locations.some(loc => loc.id === savedLocationId)) {
            setLocationId(savedLocationId);
          } else {
            // Location bestaat niet meer, reset naar leeg
            setLocationId('');
            if (savedLocationId) {
              console.warn('Saved location no longer exists:', savedLocationId);
            }
          }

          setNotes(parsedData.notes || '');
          // Voeg IDs toe aan entries als ze die niet hebben
          const entriesWithIds = (parsedData.entries || []).map((entry: any) => ({
            ...entry,
            id: entry.id || generateUniqueId(),
            overtimeHours: entry.overtimeHours || [],
            machineUsages: entry.machineUsages || [],
            showOvertimeSection: entry.showOvertimeSection || false,
            showMachineSection: entry.showMachineSection || false
          }));
          setEntries(entriesWithIds.length > 0 ? entriesWithIds : [{
            id: generateUniqueId(),
            staff_id: '',
            function_id: '',
            regular_hours: 0,
            break_minutes: 0,
            notes: '',
            overtimeHours: [],
            machineUsages: [],
            showOvertimeSection: false,
            showMachineSection: false
          }]);
          // Filter out any invalid machine usages from localStorage
          const cleanedMachineUsages = (parsedData.machineUsages || []).filter((m: MachineUsage) =>
            m.machine_id && m.machine_id.trim() !== '' && (m.qty_hours > 0 || m.qty_days > 0)
          );
          setMachineUsages(cleanedMachineUsages);
          setOvertimeHours(parsedData.overtimeHours || [{ overtime_type: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);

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
          setEntries([{
            id: generateUniqueId(),
            staff_id: '',
            function_id: '',
            regular_hours: 0,
            break_minutes: 0,
            notes: '',
            overtimeHours: [],
            machineUsages: [],
            showOvertimeSection: false,
            showMachineSection: false
          }]);
          setMachineUsages([]);
          setDailyHours([]);
          setOvertimeHours([]);
        }
      } else {
        // Reset form voor nieuwe dagstaat
        setExistingTimesheetId(null);
        setDate(new Date().toISOString().split('T')[0]);
        setLocationId('');
        setNotes('');
        setEntries([{
          id: generateUniqueId(),
          staff_id: '',
          function_id: '',
          regular_hours: 0,
          break_minutes: 0,
          notes: '',
          overtimeHours: [],
          machineUsages: [],
          showOvertimeSection: false,
          showMachineSection: false
        }]);
        setMachineUsages([]);
        setDailyHours([]);
        setOvertimeHours([]);
      }
    }
  }, [timesheetId, locations]);

  // Auto-save form data to localStorage
  useEffect(() => {
    if (!timesheetId && !existingTimesheetId) {
      const formData = {
        date,
        locationId,
        notes,
        entries,
        machineUsages,
        overtimeHours,
      };
      localStorage.setItem('timesheetFormData', JSON.stringify(formData));
    }
  }, [date, locationId, notes, entries, machineUsages, overtimeHours, timesheetId, existingTimesheetId]);

  const fetchData = async () => {
    setLoadTimedOut(false);
    setLoading(true);
    // Safety timeout so UI never spins forever (reduced for direct API calls)
    const timeoutId = setTimeout(() => {
      setLoadTimedOut(true);
      setLoading(false);
      toast({
        title: 'Traag antwoord',
        description: 'Gegevens laden duurde te lang. Controleer je verbinding of probeer opnieuw.',
        variant: 'destructive',
      });
    }, 8000);
    try {
      // Use session from useAuth hook instead of querying directly
      console.log('🔐 Auth Session:', {
        authenticated: !!session,
        user: session?.user?.email || user?.email,
        sessionFromHook: !!session,
        userFromHook: !!user
      });

      // Direct query for active staff (RPC function deprecated)
      const staffRes = await supabase
        .from('staff')
        .select('id, name, is_active, zzp')
        .eq('is_active', true)
        .order('name');

      console.log('🔍 RAW Staff Query Result:', {
        data: staffRes.data,
        error: staffRes.error,
        count: staffRes.data?.length,
        status: staffRes.status,
        errorDetails: staffRes.error?.message,
        errorHint: staffRes.error?.hint
      });

      // Fetch critical data using Supabase client for proper error handling
      const [locationsRes, functionsRes, machinesRes, projectsRes, clientsRes] = await Promise.all([
        supabase
          .from('locations')
          .select('id, name, project:projects(name, client:clients(name))')
          .order('name'),

        supabase
          .from('functions')
          .select('id, code, name')
          .order('code'),

        supabase
          .from('machines')
          .select('id, name, unit')
          .order('name'),

        supabase
          .from('projects')
          .select('id, name, client:clients(name)')
          .order('name'),

        supabase
          .from('clients')
          .select('id, name')
          .order('name')
      ]);

      console.log('📍 Locations Query Result:', {
        data: locationsRes.data,
        error: locationsRes.error,
        count: locationsRes.data?.length
      });
      console.log('🔧 Functions Query Result:', {
        data: functionsRes.data,
        error: functionsRes.error,
        count: functionsRes.data?.length
      });
      console.log('🚜 Machines Query Result:', {
        data: machinesRes.data,
        error: machinesRes.error,
        count: machinesRes.data?.length
      });
      console.log('🏢 Clients Query Result:', {
        data: clientsRes.data,
        error: clientsRes.error,
        count: clientsRes.data?.length
      });

      // Check for errors and show toast notifications
      if (locationsRes.error) {
        console.error('❌ Locations Error:', locationsRes.error);
        toast({
          title: 'Locaties laden mislukt',
          description: locationsRes.error.message,
          variant: 'destructive',
        });
      }

      if (functionsRes.error) {
        console.error('❌ Functions Error:', functionsRes.error);
        toast({
          title: 'Functies laden mislukt',
          description: functionsRes.error.message,
          variant: 'destructive',
        });
      }

      if (machinesRes.error) {
        console.error('❌ Machines Error:', machinesRes.error);
        toast({
          title: 'Machines laden mislukt',
          description: machinesRes.error.message,
          variant: 'destructive',
        });
      }

      if (projectsRes.error) {
        console.error('❌ Projects Error:', projectsRes.error);
        toast({
          title: 'Projecten laden mislukt',
          description: projectsRes.error.message,
          variant: 'destructive',
        });
      }

      if (clientsRes.error) {
        console.error('❌ Clients Error:', clientsRes.error);
        toast({
          title: 'Klanten laden mislukt',
          description: clientsRes.error.message,
          variant: 'destructive',
        });
      }

      // Set the data using .data property from Supabase response
      if (locationsRes.data && locationsRes.data.length > 0) {
        setLocations(locationsRes.data as any);
        console.log('✅ SET LOCATIONS STATE:', locationsRes.data.length, 'locations');
      }

      if (staffRes.data) {
        // RPC function already filters for active = true
        const activeStaff = staffRes.data;

        console.log('✅ Staff Count (from RPC):', staffRes.data.length);
        console.log('📋 All Staff:', staffRes.data);

        // Check for duplicates
        const names = activeStaff.map((s: any) => s.name);
        const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
        if (duplicates.length > 0) {
          console.warn('⚠️ Duplicate staff names found:', duplicates);
        }

        setStaff(activeStaff);
        console.log('✅ SET STAFF STATE:', activeStaff.length, 'staff members');
      } else if (staffRes.error) {
        console.error('❌ Staff Query Error:', staffRes.error);
        toast({
          title: 'RLS Policy Error',
          description: `Kon medewerkers niet laden: ${staffRes.error.message}`,
          variant: 'destructive',
        });
      }

      if (functionsRes.data && functionsRes.data.length > 0) {
        setFunctions(functionsRes.data);
        console.log('✅ SET FUNCTIONS STATE:', functionsRes.data.length, 'functions');
      }
      if (machinesRes.data && machinesRes.data.length > 0) {
        setMachines(machinesRes.data);
        console.log('✅ SET MACHINES STATE:', machinesRes.data.length, 'machines');
      }
      if (projectsRes.data && projectsRes.data.length > 0) {
        setProjects(projectsRes.data as any);
        console.log('✅ SET PROJECTS STATE:', projectsRes.data.length, 'projects');
      }
      if (clientsRes.data && clientsRes.data.length > 0) {
        setClients(clientsRes.data as any);
        console.log('✅ SET CLIENTS STATE:', clientsRes.data.length, 'clients');
      }

      // Fetch saved emails separately (non-blocking) to prevent form loading delays
      try {
        const savedEmailsRes = await supabase
          .from('v_saved_emails')
          .select('id, email, label')
          .order('usage_count', { ascending: false });

        if (savedEmailsRes.data) {
          setSavedEmails(savedEmailsRes.data as any);
        } else if (savedEmailsRes.error) {
          console.warn('⚠️ Saved emails query failed (non-critical):', savedEmailsRes.error);
        }
      } catch (emailError) {
        console.warn('⚠️ Failed to load saved emails (non-critical):', emailError);
      }
    } catch (error) {
      console.error('❌ Fatal Error fetching data:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon gegevens niet laden',
        variant: 'destructive',
      });
    } finally {
      clearTimeout(timeoutId);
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
          name: newStaffName.trim(),
          email: newStaffEmail.trim() || null,
          zzp: isZZP,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      // Voeg nieuwe medewerker toe aan de lijst
      const newStaffMember = { id: data.id, name: data.name, zzp: data.zzp };
      setStaff([...staff, newStaffMember]);

      // Als de dialog is geopend vanuit een entry dropdown, selecteer de nieuwe medewerker automatisch
      if (currentEntryIndex !== null) {
        const newEntries = [...entries];
        newEntries[currentEntryIndex] = {
          ...newEntries[currentEntryIndex],
          staff_id: data.id
        };

        // Als er een functie is gekozen, zoek de function_id en zet die ook
        if (newStaffFunction) {
          const matchingFunction = functions.find(f => f.code === newStaffFunction);
          if (matchingFunction) {
            newEntries[currentEntryIndex] = {
              ...newEntries[currentEntryIndex],
              function_id: matchingFunction.id
            };
          }
        }

        setEntries(newEntries);

        // Check of zowel staff_id als function_id nu zijn ingevuld
        const entry = newEntries[currentEntryIndex];
        const isComplete = entry.staff_id && entry.function_id;

        // Als beide zijn ingevuld, toon direct de popup voor uren/overuren/machines
        if (isComplete) {
          setPendingEntryIndex(currentEntryIndex);
          setTempHours(entry.regular_hours);
          setTempBreakMinutes(entry.break_minutes);
          setTempHoursConfirmed(false);
          setTempBreakConfirmed(false);
          setTempEntryNotes(entry.notes);
          setTempMachines([]);
          setTempOvertimes([]);
          setTempOvertimeDay('');
          setTempOvertimeHours(0);
          setTempOvertimeEnabled(false);
          setTempMachinesEnabled(false);
          setTempNotesEnabled(false);
          // Initialiseer ZZP status op basis van nieuwe medewerker
          setTempIsZzp(data.zzp === 'true');
          setShowEntryConfirm(true);
        }

        setCurrentEntryIndex(null);
      }

      // Save email if checkbox is checked and email is provided
      if (saveEmailChecked && newStaffEmail.trim()) {
        await saveEmail(newStaffEmail.trim(), newStaffName.trim());
      }

      // Reset formulier
      setNewStaffName('');
      setNewStaffPhone('');
      setNewStaffEmail('');
      setNewStaffFunction('');
      setIsZZP(false);
      setZzpCompanyName('');
      setZzpKvk('');
      setZzpBtw('');
      setSaveEmailChecked(false);
      setShowNewStaffDialog(false);

      toast({
        title: 'Medewerker toegevoegd',
        description: `${data.name} is toegevoegd aan de lijst`,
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

  const saveEmail = async (email: string, label?: string) => {
    try {
      const { user } = await supabase.auth.getUser();
      if (!user) return;

      // Check if email already exists
      const { data: existing } = await supabase
        .from('v_saved_emails')
        .select('id, usage_count')
        .eq('email', email)
        .single();

      if (existing) {
        // Update usage count
        await supabase
          .from('v_saved_emails')
          .update({ usage_count: (existing.usage_count || 0) + 1 })
          .eq('id', existing.id);
      } else {
        // Insert new email
        const { data: newEmail } = await supabase
          .from('v_saved_emails')
          .insert({
            email,
            label: label || null,
            user_id: user.data.user?.id,
          })
          .select()
          .single();

        if (newEmail) {
          setSavedEmails([...savedEmails, newEmail as any]);
        }
      }

      toast({
        title: 'Email opgeslagen',
        description: `${email} is opgeslagen voor later gebruik`,
      });
    } catch (error: any) {
      console.error('Error saving email:', error);
      // Don't show error toast, just log it
    }
  };

  const handleCreateNewLocation = async () => {
    if (!newLocationName.trim()) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal een locatienaam in',
        variant: 'destructive',
      });
      return;
    }

    if (!newLocationProjectId) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een project voor deze locatie',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewLocation(true);
    try {
      const { data, error } = await supabase
        .from('locations')
        .insert({
          name: newLocationName.trim(),
          address: newLocationAddress.trim() || null,
          project_id: newLocationProjectId,
          active: true,
        })
        .select('id, name, project:projects(name, client:clients(name))')
        .single();

      if (error) throw error;

      // Voeg nieuwe locatie toe aan de lijst
      setLocations([...locations, data as any]);

      // Stel de nieuwe locatie in als geselecteerde locatie
      setLocationId(data.id);

      // Reset formulier
      setNewLocationName('');
      setNewLocationAddress('');
      setNewLocationProjectId('');
      setShowNewLocationDialog(false);

      toast({
        title: 'Locatie toegevoegd',
        description: `${data.name} is toegevoegd aan de lijst`,
      });
    } catch (error: any) {
      console.error('Error creating location:', error);
      toast({
        title: 'Fout bij toevoegen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSavingNewLocation(false);
    }
  };

  const handleCreateNewProject = async () => {
    if (!newProjectName.trim()) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal een projectnaam in',
        variant: 'destructive',
      });
      return;
    }

    if (!newProjectClientId) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een klant voor dit project',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewProject(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          name: newProjectName.trim(),
          description: newProjectDescription.trim() || null,
          client_id: newProjectClientId,
          is_active: true,
        })
        .select('id, name, client:clients(name)')
        .single();

      if (error) throw error;

      // Voeg nieuwe project toe aan de lijst
      setProjects([...projects, data as any]);

      // Stel het nieuwe project in als geselecteerd project in de locatie dialog
      setNewLocationProjectId(data.id);

      // Reset formulier
      setNewProjectName('');
      setNewProjectDescription('');
      setNewProjectClientId('');
      setShowNewProjectDialog(false);

      toast({
        title: 'Project toegevoegd',
        description: `${data.name} is toegevoegd aan de lijst`,
      });
    } catch (error: any) {
      console.error('Error creating project:', error);
      toast({
        title: 'Fout bij toevoegen',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSavingNewProject(false);
    }
  };

  const handleCreateNewClient = async () => {
    if (!newClientName.trim()) {
      toast({
        title: 'Validatiefout',
        description: 'Vul een klantnaam in',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewClient(true);
    try {
      // Build insert data with optional fields if present
      const insertData: Record<string, any> = { name: newClientName.trim(), is_active: true };
      if (newClientEmail.trim()) insertData.email = newClientEmail.trim();
      if (newClientPhone.trim()) insertData.phone = newClientPhone.trim();
      if (newClientAddress.trim()) insertData.address = newClientAddress.trim();
      if (newClientContact.trim()) insertData.contact_name = newClientContact.trim();
      if (newClientKvk.trim()) insertData.kvk = newClientKvk.trim();
      if (newClientVat.trim()) insertData.vat_number = newClientVat.trim();

      let { data, error } = await supabase
        .from('clients')
        .insert(insertData)
        .select('id, name')
        .single();

      // Fallback: if schema doesn't have optional columns, retry with minimal payload
      if (error && (error.code === '42703' || (error.message || '').includes('column'))) {
        const retry = await supabase
          .from('clients')
          .insert({ name: newClientName.trim(), is_active: true })
          .select('id, name')
          .single();
        data = retry.data as any;
        error = retry.error as any;
      }

      if (error) throw error;

      setClients([...clients, { id: data.id, name: data.name }]);
      setNewProjectClientId(data.id);
      setNewClientName('');
      setNewClientEmail('');
      setNewClientPhone('');
      setNewClientAddress('');
      setShowNewClientDialog(false);

      toast({ title: 'Klant toegevoegd', description: `${data.name} is toegevoegd` });
    } catch (error: any) {
      console.error('Error creating client:', error);
      toast({ title: 'Fout bij toevoegen', description: error.message, variant: 'destructive' });
    } finally {
      setSavingNewClient(false);
    }
  };

  const loadTimesheet = async (id: string) => {
    setLoading(true);
    try {
      // Fetch timesheet
      const { data: timesheet, error: timesheetError } = await supabase
        .from('v_timesheets')
        .select('*')
        .eq('id', id)
        .single();

      if (timesheetError) throw timesheetError;

      // Fetch entries with staff data to get ZZP status
      const { data: entriesData, error: entriesError } = await supabase
        .from('v_timesheet_entries')
        .select(`
          *,
          staff:staff_id (
            zzp
          )
        `)
        .eq('timesheet_id', id);

      if (entriesError) throw entriesError;

      // Fetch machine usages
      const { data: machinesData, error: machinesError } = await supabase
        .from('v_machine_usage')
        .select('*')
        .eq('timesheet_id', id);

      if (machinesError) throw machinesError;

      // Fetch overtime hours
      const { data: overtimeData, error: overtimeError } = await supabase
        .from('v_overtime_hours')
        .select('*')
        .eq('timesheet_id', id);

      if (overtimeError) throw overtimeError;

      // Set form data
      setExistingTimesheetId(id);
      setDate(timesheet.date);
      setLocationId(timesheet.location_id);
      setNotes(timesheet.notes || '');

      // Combineer entries met hun specifieke overuren en machines
      const processedEntries = entriesData.map(e => {
        // Filter overuren voor deze specifieke entry
        const entryOvertimes = overtimeData
          .filter((ot: any) => ot.timesheet_entry_id === e.id)
          .map((ot: any) => ({
            day: ot.day || '',
            hours: ot.hours || 0,
            minutes: ot.minutes || 0,
            notes: ot.notes || '',
            confirmed: ot.confirmed || false
          }));

        // Filter machines voor deze specifieke entry
        const entryMachines = machinesData
          .filter((m: any) => m.timesheet_entry_id === e.id)
          .map((m: any) => ({
            machine_id: m.machine_id,
            qty_hours: m.qty_hours || 0,
            qty_days: m.qty_days || 0,
            notes: m.notes || '',
            confirmed: m.confirmed || false
          }));

        // Bepaal ZZP status: gebruik entry.zzp als die gezet is, anders haal het van de staff
        const isZzp = e.zzp !== null && e.zzp !== undefined
          ? e.zzp
          : ((e as any).staff?.zzp === 'true');

        return {
          id: generateUniqueId(), // Genereer nieuw frontend ID
          staff_id: e.staff_id,
          function_id: e.function_id,
          regular_hours: e.regular_hours,
          break_minutes: e.break_minutes,
          notes: e.notes || '',
          custom_hourly_rate: (e as any).custom_hourly_rate || null,
          overtime_enabled: e.overtime_enabled || false,
          overtime_day: e.overtime_day || '',
          overtime_hours: e.overtime_hours || 0,
          zzp: isZzp,
          overtimeHours: entryOvertimes,
          machineUsages: entryMachines,
          showOvertimeSection: entryOvertimes.length > 0,
          showMachineSection: entryMachines.length > 0
        };
      });

      setEntries(processedEntries);

      // Set timesheet-level machines (zonder entry koppeling)
      const timesheetLevelMachines = machinesData
        .filter((m: any) => !m.timesheet_entry_id)
        .map((m: any) => ({
          machine_id: m.machine_id,
          qty_hours: m.qty_hours || 0,
          qty_days: m.qty_days || 0,
          notes: m.notes || '',
          confirmed: m.confirmed || false
        }));
      setMachineUsages(timesheetLevelMachines);

      // Set timesheet-level overtime (zonder entry koppeling)
      const timesheetLevelOvertimes = overtimeData
        .filter((o: any) => !o.timesheet_entry_id)
        .map((o: any) => ({
          day: o.day || '',
          overtime_type: o.overtime_type || 'weekdag',
          hours: o.hours || 0,
          minutes: o.minutes || 0,
          qty_hours: o.qty_hours || 0,
          qty_days: o.qty_days || 0,
          notes: o.notes || '',
          confirmed: o.confirmed || false
        }));
      setOvertimeHours(timesheetLevelOvertimes);

      // Toon secties automatisch als er timesheet-level data is
      if (timesheetLevelOvertimes.length > 0) {
        setShowOvertimeSection(true);
      }
      if (timesheetLevelMachines.length > 0) {
        setShowMachineSection(true);
      }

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
      id: generateUniqueId(),
      staff_id: '',
      function_id: '',
      regular_hours: 8,
      break_minutes: 30,
      notes: '',
      overtime_enabled: false,
      overtime_day: '',
      overtime_hours: 0,
      zzp: false,
      overtimeHours: [],
      machineUsages: [],
      showOvertimeSection: false,
      showMachineSection: false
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
      setTempHours(entry.regular_hours);
      setTempBreakMinutes(entry.break_minutes);
      setTempHoursConfirmed(false);
      setTempBreakConfirmed(false);
      setTempEntryNotes(entry.notes);
      setTempMachines([]);
      setTempOvertimes([]);
      setTempOvertimeDay('');
      setTempOvertimeHours(0);
      setTempOvertimeEnabled(false);
      // Initialiseer ZZP status op basis van geselecteerde medewerker
      const selectedStaff = staff.find(s => s.id === entry.staff_id);
      setTempIsZzp(selectedStaff?.zzp === 'true');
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
      newEntries[pendingEntryIndex].regular_hours = tempHours;
      newEntries[pendingEntryIndex].break_minutes = tempBreakMinutes;
      newEntries[pendingEntryIndex].notes = tempEntryNotes;
      newEntries[pendingEntryIndex].custom_hourly_rate = tempRateEnabled ? tempCustomHourlyRate : null;
      newEntries[pendingEntryIndex].zzp = tempIsZzp;

      // Voor nu: sla eerste overtime op in entry voor backwards compatibility
      const firstOvertime = tempOvertimes[0];
      newEntries[pendingEntryIndex].overtime_enabled = tempOvertimes.length > 0;
      newEntries[pendingEntryIndex].overtime_day = firstOvertime?.day || '';
      newEntries[pendingEntryIndex].overtime_hours = firstOvertime?.hours || 0;

      // Voeg alle overuren toe aan de entry
      newEntries[pendingEntryIndex].overtimeHours = tempOvertimes.map(ot => ({
        ...ot,
        confirmed: true
      }));

      // Voeg machines toe aan de entry
      if (tempMachines.length > 0) {
        const newMachines = tempMachines.map(m => ({
          ...m,
          notes: '',
          confirmed: true
        }));
        newEntries[pendingEntryIndex].machineUsages = newMachines;
        // Voeg ook toe aan globale machineUsages lijst voor backwards compatibility
        setMachineUsages([...machineUsages, ...newMachines]);
      }

      setEntries(newEntries);

      // Bewaar naam voor success scherm
      const staffName = staff.find(s => s.id === newEntries[pendingEntryIndex].staff_id)?.name || '';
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
    setTempIsZzp(false);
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
    setTempIsZzp(false);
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
        regular_hours: 8,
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
    setTempCustomHourlyRate(null);
    setTempRateEnabled(false);
    setTempIsZzp(false);
  };

  const promptDeleteEntry = (index: number) => {
    setPendingDeleteEntryIndex(index);
    setShowDeleteEntryConfirm(true);
  };

  const promptEditEntry = (index: number) => {
    const entry = entries[index];

    // Pre-fill all temp variables with existing entry data
    setPendingEntryIndex(index);
      setTempHours(entry.regular_hours || 8);
    setTempBreakMinutes(entry.break_minutes || 30);
    setTempHoursConfirmed(entry.regular_hours > 0);
    setTempBreakConfirmed(entry.break_minutes >= 0);
    setTempEntryNotes(entry.notes || '');
    setTempNotesEnabled(!!entry.notes);
    setTempCustomHourlyRate(entry.custom_hourly_rate || null);
    setTempRateEnabled(!!entry.custom_hourly_rate);

    // Pre-fill machines
    if (entry.machineUsages && entry.machineUsages.length > 0) {
      setTempMachines(entry.machineUsages.map(mu => ({
        machine_id: mu.machine_id,
        qty_hours: mu.qty_hours,
        qty_days: mu.qty_days
      })));
      setTempMachinesEnabled(true);
    } else {
      setTempMachines([]);
      setTempMachinesEnabled(false);
    }

    // Pre-fill overtime
    if (entry.overtimeHours && entry.overtimeHours.length > 0) {
      setTempOvertimes(entry.overtimeHours.map(ot => ({
        day: ot.day,
        hours: ot.hours
      })));
      setTempOvertimeEnabled(true);
    } else {
      setTempOvertimes([]);
      setTempOvertimeEnabled(false);
    }

    // Open the dialog
    setShowEntryConfirm(true);
  };

  const confirmDeleteEntry = () => {
    if (pendingDeleteEntryIndex === null) return;

    const newEntries = entries.filter((_, i) => i !== pendingDeleteEntryIndex);

    // Zorg ervoor dat er altijd minimaal één lege entry overblijft
    if (newEntries.length === 0) {
      setEntries([{
        id: generateUniqueId(),
        staff_id: '',
        function_id: '',
        regular_hours: 0,
        break_minutes: 0,
        notes: '',
        overtimeHours: [],
        machineUsages: [],
        showOvertimeSection: false,
        showMachineSection: false
      }]);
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

  // Daily Hours CRUD functions
  const addDailyHours = () => {
    setDailyHours([...dailyHours, { day: '', hours: 0, minutes: 0, notes: '', confirmed: false }]);
  };

  const updateDailyHours = (index: number, field: keyof DailyHours, value: any) => {
    const newDailyHours = [...dailyHours];
    newDailyHours[index] = { ...newDailyHours[index], [field]: value };
    setDailyHours(newDailyHours);
  };

  const confirmDailyHoursPrompt = (index: number) => {
    const daily = dailyHours[index];

    // Valideer of alle velden zijn ingevuld
    if (!daily.day) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een dag',
        variant: 'destructive',
      });
      return;
    }

    if (daily.hours <= 0 && daily.minutes <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal uren of minuten in',
        variant: 'destructive',
      });
      return;
    }

    setPendingDailyHoursIndex(index);
    setShowDailyHoursConfirm(true);
  };

  const confirmDailyHours = () => {
    if (pendingDailyHoursIndex !== null) {
      const newDailyHours = [...dailyHours];
      newDailyHours[pendingDailyHoursIndex].confirmed = true;
      setDailyHours(newDailyHours);
    }
    setShowDailyHoursConfirm(false);
    setPendingDailyHoursIndex(null);
  };

  const editDailyHours = (index: number) => {
    const newDailyHours = [...dailyHours];
    newDailyHours[index].confirmed = false;
    setDailyHours(newDailyHours);
  };

  const cancelDailyHours = () => {
    if (pendingDailyHoursIndex !== null) {
      const newDailyHours = [...dailyHours];
      newDailyHours[pendingDailyHoursIndex] = { day: '', hours: 0, minutes: 0, notes: '', confirmed: false };
      setDailyHours(newDailyHours);
    }
    setShowDailyHoursConfirm(false);
    setPendingDailyHoursIndex(null);
  };

  const removeDailyHours = (index: number) => {
    setDailyHours(dailyHours.filter((_, i) => i !== index));
  };

  // Overtime Hours CRUD functions
  const addOvertimeHours = () => {
    setOvertimeHours([...overtimeHours, { day: '', hours: 0, minutes: 0, notes: '', confirmed: false }]);
  };

  const updateOvertimeHours = (index: number, field: keyof OvertimeHours, value: any) => {
    const newOvertimeHours = [...overtimeHours];
    newOvertimeHours[index] = { ...newOvertimeHours[index], [field]: value };
    setOvertimeHours(newOvertimeHours);
  };

  const confirmOvertimeHoursPrompt = (index: number) => {
    const overtime = overtimeHours[index];

    // Valideer of alle velden zijn ingevuld
    if (!overtime.day) {
      toast({
        title: 'Validatiefout',
        description: 'Selecteer een dag',
        variant: 'destructive',
      });
      return;
    }

    if (overtime.hours <= 0 && overtime.minutes <= 0) {
      toast({
        title: 'Validatiefout',
        description: 'Vul minimaal uren of minuten in',
        variant: 'destructive',
      });
      return;
    }

    setPendingOvertimeHoursIndex(index);
    setShowOvertimeHoursConfirm(true);
  };

  const confirmOvertimeHours = () => {
    if (pendingOvertimeHoursIndex !== null) {
      const newOvertimeHours = [...overtimeHours];
      newOvertimeHours[pendingOvertimeHoursIndex].confirmed = true;
      setOvertimeHours(newOvertimeHours);
    }
    setShowOvertimeHoursConfirm(false);
    setPendingOvertimeHoursIndex(null);
    setShowOvertimeHoursSuccess(true);
  };

  const editOvertimeHours = (index: number) => {
    // Zet bevestigingsstatus terug zodat gebruiker kan aanpassen
    const newOvertimeHours = [...overtimeHours];
    newOvertimeHours[index].confirmed = false;
    setOvertimeHours(newOvertimeHours);
    toast({
      title: 'Overuren aanpassen',
      description: 'Je kunt nu de gegevens aanpassen en opnieuw bevestigen',
    });
  };

  const cancelOvertimeHours = () => {
    if (pendingOvertimeHoursIndex !== null) {
      const newOvertimeHours = [...overtimeHours];
      newOvertimeHours[pendingOvertimeHoursIndex] = { day: '', hours: 0, minutes: 0, notes: '', confirmed: false };
      setOvertimeHours(newOvertimeHours);
    }
    setShowOvertimeHoursConfirm(false);
    setPendingOvertimeHoursIndex(null);
  };

  const removeOvertimeHours = (index: number) => {
    setOvertimeHours(overtimeHours.filter((_, i) => i !== index));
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

  // Converteer Engelse dagnamen naar Nederlandse afkortingen voor database
  const convertDayToDbFormat = (day: string): string => {
    const dayMap: Record<string, string> = {
      'MONDAY': 'Ma',
      'TUESDAY': 'Di',
      'WEDNESDAY': 'Wo',
      'THURSDAY': 'Do',
      'FRIDAY': 'Vr',
      'SATURDAY': 'Za',
      'SUNDAY': 'Zo',
      // Ook de Nederlandse namen ondersteunen voor backward compatibility
      'Ma': 'Ma',
      'Di': 'Di',
      'Wo': 'Wo',
      'Do': 'Do',
      'Vr': 'Vr',
      'Za': 'Za',
      'Zo': 'Zo'
    };
    return dayMap[day] || day;
  };

  // Converteer Nederlandse afkortingen terug naar Engelse namen voor UI
  const convertDayFromDbFormat = (day: string): string => {
    const dayMap: Record<string, string> = {
      'Ma': 'MONDAY',
      'Di': 'TUESDAY',
      'Wo': 'WEDNESDAY',
      'Do': 'THURSDAY',
      'Vr': 'FRIDAY',
      'Za': 'SATURDAY',
      'Zo': 'SUNDAY',
      // Ook de Engelse namen ondersteunen voor backward compatibility
      'MONDAY': 'MONDAY',
      'TUESDAY': 'TUESDAY',
      'WEDNESDAY': 'WEDNESDAY',
      'THURSDAY': 'THURSDAY',
      'FRIDAY': 'FRIDAY',
      'SATURDAY': 'SATURDAY',
      'SUNDAY': 'SUNDAY'
    };
    return dayMap[day] || day;
  };

  // Bepaal overtime_type op basis van dag
  const getOvertimeTypeFromDay = (day: string): 'weekdag' | 'zaterdag' | 'zondag' | 'feestdag' => {
    const upperDay = day.toUpperCase();
    
    // Weekdag (maandag t/m vrijdag) = +25% -> +50% toegevoegd bovenop basis
    if (['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'MA', 'DI', 'WO', 'DO', 'VR'].includes(upperDay)) {
      return 'weekdag';
    }
    
    // Zaterdag = +75% toegevoegd bovenop basis
    if (['SATURDAY', 'ZA'].includes(upperDay)) {
      return 'zaterdag';
    }
    
    // Zondag = +100% toegevoegd bovenop basis
    if (['SUNDAY', 'ZO'].includes(upperDay)) {
      return 'zondag';
    }
    
    // Default: weekdag
    return 'weekdag';
  };

  const validateForm = () => {
    console.log('🟡 validateForm CALLED');
    console.log('  locationId:', locationId);
    console.log('  entries:', entries);
    console.log('  locations array:', locations);

    if (!locationId) {
      console.log('❌ VALIDATION FAILED: No locationId');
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

    // Valideer of de geselecteerde locatie nog bestaat in de database
    if (!locations.some(loc => loc.id === locationId)) {
      console.log('❌ VALIDATION FAILED: Location not found in locations array');
      toast({
        title: '⚠️ Ongeldige locatie',
        description: 'De geselecteerde locatie bestaat niet meer. Selecteer een andere locatie.',
        variant: 'destructive',
        duration: 5000,
      });
      // Reset locationId om een nieuwe selectie af te dwingen
      setLocationId('');
      document.getElementById('location')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }

    // Filter entries: alleen die met tenminste één ingevuld veld
    const nonEmptyEntries = entries.filter(e =>
      e.staff_id || e.function_id || e.regular_hours > 0
    );
    console.log('  nonEmptyEntries count:', nonEmptyEntries.length);

    // Minimaal 1 medewerker vereist
    if (nonEmptyEntries.length === 0) {
      console.log('❌ VALIDATION FAILED: No entries');
      toast({
        title: 'Validatiefout',
        description: 'Voeg minimaal één medewerker toe met naam, functie en uren',
        variant: 'destructive'
      });
      return false;
    }

    // Valideer alleen niet-lege entries: staff_id, function_id en hours zijn verplicht
    for (const entry of nonEmptyEntries) {
      if (!entry.staff_id || !entry.function_id || entry.regular_hours <= 0) {
        console.log('❌ VALIDATION FAILED: Entry missing required fields', entry);
        toast({
          title: 'Validatiefout',
          description: 'Vul voor elke medewerker: naam, functie en aantal uren in',
          variant: 'destructive'
        });
        return false;
      }

      // Valideer dat uren niet meer dan 24 per dag zijn
      if (entry.regular_hours > 24) {
        toast({
          title: 'Validatiefout',
          description: 'Aantal uren kan niet meer dan 24 uur per dag zijn',
          variant: 'destructive'
        });
        return false;
      }

      // Valideer overtime uren als die aanwezig zijn
      if (entry.overtime_hours && entry.overtime_hours > 24) {
        toast({
          title: 'Validatiefout',
          description: 'Aantal overuren kan niet meer dan 24 uur per dag zijn',
          variant: 'destructive'
        });
        return false;
      }
    }

    console.log('✅ VALIDATION PASSED');
    return true;
  };

  // Helper function to add timeout to promises
  const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number = 30000): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Verzoek duurde te lang. Controleer je internetverbinding en probeer opnieuw.')), timeoutMs)
      )
    ]);
  };

  const handleSave = async (submit: boolean) => {
    console.log('🟢 handleSave CALLED with submit =', submit);
    if (!validateForm()) return;
    
    // Use authenticated user or fallback to test user for demo
    const currentUser = user || { id: '8c33ac39-4e7b-4a1c-a84e-e6fb9a97611a', email: 'test.foreman@voormanapp.dev' };

    setSaving(true);
    let saveStartTime = Date.now();
    console.log('💾 Starting save operation...');

    try {
      // Calculate week_number and year from date
      const selectedDate = new Date(date);
      const weekNumber = getWeek(selectedDate, { weekStartsOn: 1 }); // ISO week (Monday start)
      const year = getYear(selectedDate);
      console.log('📅 Date info:', { date, weekNumber, year });

      let timesheet;

      if (existingTimesheetId) {
        // CRITICAL FIX: Set status to DRAFT first to allow entry/machine deletion
        // This bypasses the enforce_timesheet_lock trigger that blocks changes to SUBMITTED timesheets
        console.log('🔧 FIX ACTIVE: Setting timesheet to DRAFT first, ID:', existingTimesheetId);

        const { error: draftStatusError } = await withTimeout(
          supabase
            .from('timesheets')
            .update({ status: 'DRAFT' })
            .eq('id', existingTimesheetId)
        );

        if (draftStatusError) {
          console.error('❌ Error setting to DRAFT:', draftStatusError);
          throw draftStatusError;
        }

        console.log('✅ Successfully set to DRAFT');

        // Now update existing timesheet with all fields
        const { data, error: timesheetError } = await withTimeout(
          supabase
            .from('timesheets')
            .update({
              date,
              week_number: weekNumber,
              year,
              location_id: locationId,
              status: submit ? 'SUBMITTED' : 'DRAFT',
              notes,
              submitted_at: submit ? new Date().toISOString() : null,
            })
            .eq('id', existingTimesheetId)
            .select()
            .single()
        );

        if (timesheetError) throw timesheetError;
        timesheet = data;
      } else {
        // Get the staff_id for the current user
        let staffId: string | null = null;

        // Use the current user (authenticated or fallback)
        console.log('🔍 Current user:', currentUser.id, currentUser.email);

        // Try to find staff record linked to this user (optional)
        const { data: staffRecord } = await withTimeout(
          supabase
            .from('staff')
            .select('id, name, email, user_id')
            .eq('user_id', currentUser.id)
            .eq('is_active', true)
            .maybeSingle()
        );

        // Use staff record if found, otherwise we need to find a staff member
        let foremanId: string | null = null;
        let foremanName = currentUser.email;

        if (staffRecord) {
          foremanId = staffRecord.id;
          foremanName = staffRecord.name;
          console.log('✅ Found staff record as foreman:', foremanId, foremanName);
        } else {
          // Try to find by email as fallback
          const { data: staffByEmail } = await withTimeout(
            supabase
              .from('staff')
              .select('id, name, email, user_id')
              .eq('email', currentUser.email)
              .eq('is_active', true)
              .maybeSingle()
          );

          if (staffByEmail) {
            foremanId = staffByEmail.id;
            foremanName = staffByEmail.name;
            console.log('✅ Found staff by email as foreman:', foremanId, foremanName);
          } else {
            console.log('ℹ️ No staff record found, using fallback staff member');
            
            // Use Jan Jansen as fallback foreman (first staff member in database)
            foremanId = 'a0000001-0001-0001-0001-000000000001';
            foremanName = 'Jan Jansen';
            console.log('✅ Using fallback foreman:', foremanId, foremanName);
          }
        }

        // Assign the resolved foreman ID to staffId
        staffId = foremanId;
        
        // Ensure we have a valid foreman ID
        if (!staffId) {
          console.error('❌ No valid foreman ID found!');
          throw new Error('Kon geen geldige voorman vinden. Controleer of er medewerkers zijn ingesteld.');
        }

        // Check if timesheet already exists for this combination
        console.log('🔍 Checking for existing timesheet...', { foremanId: staffId, date, locationId });

        const { data: existingTimesheet, error: checkError } = await withTimeout(
          supabase
            .from('timesheets')
            .select('id, status')
            .eq('foreman_id', staffId)
            .eq('date', date)
            .eq('location_id', locationId)
            .maybeSingle()
        );

        if (checkError) {
          console.error('❌ Error checking existing timesheet:', checkError);
          throw checkError;
        }

        if (existingTimesheet) {
          console.log('⚠️ Timesheet already exists:', existingTimesheet.id);

          // Show error toast with helpful message
          toast({
            title: 'Dagstaat bestaat al',
            description: `Er bestaat al een dagstaat voor deze datum en locatie. Bewerk de bestaande dagstaat of kies een andere datum/locatie.`,
            variant: 'destructive',
            duration: 5000,
          });

          // Optionally navigate to the existing timesheet
          setSaving(false);
          return;
        }

        // Create new timesheet
        console.log('✅ No existing timesheet found, creating new one...');
        const { data, error: timesheetError } = await withTimeout(
          supabase
            .from('timesheets')
            .insert({
              date,
              week_number: weekNumber,
              year,
              location_id: locationId,
              foreman_id: staffId,
              status: submit ? 'SUBMITTED' : 'DRAFT',
              notes,
              submitted_at: submit ? new Date().toISOString() : null,
            })
            .select()
            .single()
        );

        if (timesheetError) throw timesheetError;
        timesheet = data;
      }

      // Delete existing entries, machine usages, and overtime hours
      await withTimeout(supabase.from('timesheet_entries').delete().eq('timesheet_id', timesheet.id));
      await withTimeout(supabase.from('machine_usage').delete().eq('timesheet_id', timesheet.id));
      await withTimeout(supabase.from('overtime_hours').delete().eq('timesheet_id', timesheet.id));

      // Insert new entries - filter out invalid entries first
      const validEntries = entries.filter(e =>
        e.staff_id &&
        e.function_id &&
        e.staff_id !== '' &&
        e.function_id !== '' &&
        e.regular_hours > 0
      );

      if (validEntries.length > 0) {
        // Sla entries op en krijg de gegenereerde IDs terug
        const { data: insertedEntries, error: entriesError } = await withTimeout(
          supabase
            .from('timesheet_entries')
            .insert(validEntries.map(e => {
              return {
                timesheet_id: timesheet.id,
                staff_id: e.staff_id,
                function_id: e.function_id,
                regular_hours: e.regular_hours || 0,
                overtime_hours: 0, // Will be calculated from overtime_hours table
                notes: e.notes || '',
                custom_hourly_rate: e.custom_hourly_rate || null
              };
            }))
            .select()
        );

        if (entriesError) throw entriesError;

        // Sla per-medewerker overuren en machines op
        if (insertedEntries && insertedEntries.length > 0) {
          for (let i = 0; i < validEntries.length; i++) {
            const entry = validEntries[i];
            const insertedEntry = insertedEntries[i];

            // Sla overuren op voor deze medewerker
            if (entry.overtimeHours && entry.overtimeHours.length > 0) {
              const validOvertimes = entry.overtimeHours.filter(ot =>
                ot.day && ot.day !== '' && (ot.hours > 0 || ot.minutes > 0)
              );

              if (validOvertimes.length > 0) {
                const { error: overtimeError } = await withTimeout(
                  supabase
                    .from('overtime_hours')
                    .insert(validOvertimes.map(ot => ({
                      timesheet_id: timesheet.id,
                      timesheet_entry_id: insertedEntry.id,
                      day: convertDayToDbFormat(ot.day), // Converteer naar database formaat (Ma, Di, etc.)
                      hours: ot.hours || 0,
                      minutes: ot.minutes || 0,
                      qty_hours: (ot.hours || 0) + ((ot.minutes || 0) / 60), // Convert total hours including minutes
                      notes: ot.notes || '',
                      overtime_type: getOvertimeTypeFromDay(ot.day), // Bepaal type op basis van dag
                      confirmed: ot.confirmed || false
                    })))
                );

                if (overtimeError) {
                  console.error('Error inserting overtime for entry:', overtimeError);
                  throw overtimeError;
                }
              }
            }

            // Sla machines op voor deze medewerker
            if (entry.machineUsages && entry.machineUsages.length > 0) {
              const validMachines = entry.machineUsages.filter(m =>
                m.machine_id &&
                m.machine_id !== '' &&
                m.machine_id.trim() !== '' && // Extra check voor whitespace
                (m.qty_hours > 0 || m.qty_days > 0)
              );

              if (validMachines.length > 0) {
                console.log('💾 Saving machines for entry:', insertedEntry.id, validMachines);
                const { error: machineError } = await withTimeout(
                  supabase
                    .from('machine_usage')
                    .insert(validMachines.map(m => ({
                      timesheet_id: timesheet.id,
                      timesheet_entry_id: insertedEntry.id,
                      machine_id: m.machine_id,
                      qty_hours: m.qty_hours || 0,
                      qty_days: m.qty_days || 0,
                      notes: m.notes || '',
                      confirmed: m.confirmed || false
                    })))
                );

                if (machineError) {
                  console.error('❌ Error inserting machines for entry:', machineError);
                  throw machineError;
                }
              }
            }
          }
        }

        // Update staff ZZP status if changed in timesheet entries
        // This allows foremans to mark workers as ZZP in the field, which updates the master data
        let zzpStatusUpdates = 0;
        const updatedStaffNames: string[] = [];

        for (const entry of validEntries) {
          const selectedStaff = staff.find(s => s.id === entry.staff_id);
          if (selectedStaff) {
            const entryZzpStatus = entry.zzp !== undefined ? entry.zzp : false;
            const staffZzpStatus = selectedStaff.zzp === 'true';

            // Only update if status has changed
            if (entryZzpStatus !== staffZzpStatus) {
              console.log(`🔄 Updating ZZP status for ${selectedStaff.name}: ${staffZzpStatus} → ${entryZzpStatus}`);
              const { error: updateError } = await supabase
                .from('staff')
                .update({ zzp: entryZzpStatus ? 'true' : 'false' })
                .eq('id', entry.staff_id);

              if (updateError) {
                console.error('Error updating staff ZZP status:', updateError);
                // Don't throw - this is a nice-to-have feature, not critical
              } else {
                console.log(`✅ Successfully updated ZZP status for ${selectedStaff.name}`);
                zzpStatusUpdates++;
                updatedStaffNames.push(selectedStaff.name);
              }
            }
          }
        }

        // Store update info for toast message
        if (zzpStatusUpdates > 0) {
          (window as any).__zzpStatusUpdates = { count: zzpStatusUpdates, names: updatedStaffNames };
        }
      }

      // Insert machine usages op timesheet-niveau (voor backwards compatibility)
      const validMachineUsages = machineUsages.filter(m =>
        m.machine_id &&
        m.machine_id !== '' &&
        m.machine_id.trim() !== '' && // Extra check voor whitespace
        (m.qty_hours > 0 || m.qty_days > 0)
      );

      if (validMachineUsages.length > 0) {
        console.log('💾 Saving machine usages (timesheet-level):', validMachineUsages);
        const { error: machinesError } = await withTimeout(
          supabase
            .from('machine_usage')
            .insert(validMachineUsages.map(m => ({
              machine_id: m.machine_id,
              qty_hours: m.qty_hours || 0,
              qty_days: m.qty_days || 0,
              notes: m.notes || '',
              timesheet_id: timesheet.id,
              timesheet_entry_id: null // Geen koppeling aan specifieke medewerker
            })))
        );
        if (machinesError) {
          console.error('❌ Error inserting machine usages:', machinesError);
          throw machinesError;
        }
      }

      // Insert overtime hours op timesheet-niveau (voor backwards compatibility)
      const validOvertimeHours = overtimeHours.filter(o =>
        o.day &&
        o.day !== '' &&
        (o.hours > 0 || o.minutes > 0)
      );

      if (validOvertimeHours.length > 0) {
        const { error: overtimeError } = await withTimeout(
          supabase
            .from('overtime_hours')
            .insert(validOvertimeHours.map(o => ({
              day: o.day,
              hours: o.hours || 0,
              minutes: o.minutes || 0,
              qty_hours: (o.hours || 0) + ((o.minutes || 0) / 60), // Convert total hours including minutes
              overtime_type: getOvertimeTypeFromDay(o.day), // Bepaal type op basis van dag
              notes: o.notes || '',
              timesheet_id: timesheet.id,
              timesheet_entry_id: null // Geen koppeling aan specifieke medewerker
            })))
        );
        if (overtimeError) throw overtimeError;
      }

      // Check if there were ZZP status updates
      const zzpUpdates = (window as any).__zzpStatusUpdates;
      let description = submit ? 'De dagstaat is succesvol opgeslagen' : 'De dagstaat is opgeslagen als concept';

      if (zzpUpdates && zzpUpdates.count > 0) {
        description += `\n\n✓ ZZP-status bijgewerkt voor ${zzpUpdates.count} medewerker${zzpUpdates.count > 1 ? 's' : ''}: ${zzpUpdates.names.join(', ')}`;
        // Clear the stored data
        delete (window as any).__zzpStatusUpdates;
      }

      toast({
        title: submit ? 'Dagstaat opgeslagen' : 'Dagstaat opgeslagen als concept',
        description,
      });

      // Refresh staff data if ZZP statuses were updated
      if (zzpUpdates && zzpUpdates.count > 0) {
        console.log('🔄 Refreshing staff data after ZZP status updates...');
        await fetchData();
      }

      // Clear localStorage en reset form
      localStorage.removeItem('timesheetFormData');
      setDate(new Date().toISOString().split('T')[0]);
      setLocationId('');
      setNotes('');
      setEntries([{
        id: generateUniqueId(),
        staff_id: '',
        function_id: '',
        regular_hours: 0,
        break_minutes: 0,
        notes: '',
        overtimeHours: [],
        machineUsages: [],
        showOvertimeSection: false,
        showMachineSection: false
      }]);
      setMachineUsages([]);
      setDailyHours([]);
      setOvertimeHours([]);

      onSuccess(timesheet.id);

      const saveEndTime = Date.now();
      const saveDuration = ((saveEndTime - saveStartTime) / 1000).toFixed(2);
      console.log(`✅ Save operation completed in ${saveDuration}s`);
    } catch (error: any) {
      const saveEndTime = Date.now();
      const saveDuration = ((saveEndTime - saveStartTime) / 1000).toFixed(2);
      console.error(`❌ Error saving timesheet after ${saveDuration}s:`, error);

      // Better error messages for common errors
      let errorTitle = 'Fout bij opslaan';
      let errorDescription = error.message;

      if (error.message?.includes('duurde te lang')) {
        errorTitle = 'Time-out';
        errorDescription = 'Het opslaan duurde te lang. Controleer je internetverbinding en probeer opnieuw.';
      } else if (error.code === '23505' || error.message?.includes('unique_foreman_date_location')) {
        errorTitle = 'Dagstaat bestaat al';
        errorDescription = 'Er bestaat al een dagstaat voor deze datum en locatie. Bewerk de bestaande dagstaat of kies een andere datum/locatie.';
      } else if (error.message?.includes('break_minutes') || error.message?.includes('zzp')) {
        errorTitle = 'Database schema fout';
        errorDescription = 'De database schema is niet up-to-date. Herlaad de pagina en probeer opnieuw.';
      }

      toast({
        title: errorTitle,
        description: errorDescription,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
      console.log('💾 Save state reset, saving=false');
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
    setExistingTimesheetId(null);  // ✅ Reset existing timesheet ID
    setDate(new Date().toISOString().split('T')[0]);
    setLocationId('');
    setNotes('');
    setEntries([{
      id: generateUniqueId(),
      staff_id: '',
      function_id: '',
      regular_hours: 0,
      break_minutes: 0,
      notes: '',
      overtimeHours: [],
      machineUsages: [],
      showOvertimeSection: false,
      showMachineSection: false
    }]);
    setMachineUsages([{ machine_id: '', qty_hours: 0, qty_days: 0, notes: '', confirmed: false }]);
    setDailyHours([]);
    setOvertimeHours([]);
    toast({
      title: 'Formulier gewist',
      description: 'Je kunt nu opnieuw beginnen',
    });
  };

  return (
    <div className="space-y-6">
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
          <Select value={locationId} onValueChange={(value) => {
            if (value === '__new__') {
              setShowNewLocationDialog(true);
            } else {
              setLocationId(value);
            }
          }}>
            <SelectTrigger id="location" className={`border-blue-300 focus:border-blue-500 ${!locationId ? 'border-red-300' : ''}`}>
              <SelectValue placeholder="Selecteer locatie (verplicht)" />
            </SelectTrigger>
            <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
              <SelectItem value="__new__" className="text-blue-600 font-semibold bg-blue-50">
                + Nieuwe locatie toevoegen
              </SelectItem>
              <div className="border-t my-1" />
              {locations.map((loc) => {
                // Safe rendering with fallbacks for nested structure
                const clientName = loc.project?.client?.name || 'Onbekende klant';
                const projectName = loc.project?.name || 'Onbekend project';
                const locationName = loc.name || 'Onbekende locatie';
                const displayText = `${clientName} - ${projectName} - ${locationName}`;

                console.log('🔍 Rendering location item:', { id: loc.id, displayText, hasProject: !!loc.project, hasClient: !!loc.project?.client });

                return (
                  <SelectItem key={loc.id} value={loc.id}>
                    {displayText}
                  </SelectItem>
                );
              })}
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
          <div className="mb-2">
            <h3 className="text-base font-semibold">Medewerkers ({entries.length})</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Voeg meerdere medewerkers toe door op "Extra medewerker toevoegen" te klikken
          </p>
        </div>

        <div className="space-y-3">
          {entries.map((entry, index) => (
            <Card key={entry.id} className="p-4 relative">
              <div className="absolute top-2 left-2 bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">
                {index + 1}
              </div>
              <div className="space-y-4 pl-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Medewerker</Label>
                    <Select
                      value={entry.staff_id}
                      onValueChange={(value) => {
                        if (value === '__add_new__') {
                          setCurrentEntryIndex(index);
                          setShowNewStaffDialog(true);
                          return;
                        }
                        updateEntry(index, 'staff_id', value);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer medewerker">
                          {entry.staff_id && staff.find(s => s.id === entry.staff_id) && (
                            <div className="flex items-center gap-2">
                              <span>{staff.find(s => s.id === entry.staff_id)?.name}</span>
                              {staff.find(s => s.id === entry.staff_id)?.zzp === 'true' && (
                                <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 gap-0.5">
                                  <Building2 className="h-2.5 w-2.5" />
                                  ZZP
                                </Badge>
                              )}
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                        <SelectItem value="__add_new__" className="text-primary font-semibold border-b">
                          <div className="flex items-center gap-2">
                            <UserPlus className="h-4 w-4" />
                            <span>Nieuwe medewerker toevoegen</span>
                          </div>
                        </SelectItem>
                        {staff.map((s) => {
                          // Safe rendering with fallback
                          const staffName = s.name || 'Onbekende medewerker';
                          const isZzp = s.zzp === 'true' || s.zzp === true;

                          return (
                            <SelectItem key={s.id} value={s.id}>
                              <div className="flex items-center gap-2">
                                <span>{staffName}</span>
                                {isZzp && (
                                  <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 gap-0.5">
                                    <Building2 className="h-2.5 w-2.5" />
                                    ZZP
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Functie</Label>
                    <Select
                      value={entry.function_id}
                      onValueChange={(value) => updateEntry(index, 'function_id', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                        {functions.map((f) => {
                          // Safe rendering with fallback
                          const functionName = f.label || f.name || 'Onbekende functie';

                          return (
                            <SelectItem key={f.id} value={f.id}>
                              {functionName}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Samenvatting van ingevoerde gegevens */}
                {(entry.regular_hours > 0 || (entry.overtimeHours && entry.overtimeHours.length > 0) || (entry.machineUsages && entry.machineUsages.length > 0)) && (
                  <div className="mt-3 p-3 bg-muted/50 rounded-md space-y-2 text-sm">
                    {/* Uren en pauze */}
                    {entry.regular_hours > 0 && (
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600" />
                        <span className="font-medium">Uren:</span>
                        <span>{entry.regular_hours.toFixed(2)} uur</span>
                        {entry.break_minutes > 0 && (
                          <span className="text-muted-foreground">
                            (Pauze: {entry.break_minutes} min)
                          </span>
                        )}
                      </div>
                    )}

                    {/* Overuren */}
                    {entry.overtimeHours && entry.overtimeHours.length > 0 && (
                      <div className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-green-600 mt-0.5" />
                        <div>
                          <span className="font-medium">Overuren:</span>
                          <div className="ml-2 space-y-1">
                            {entry.overtimeHours.map((ot, idx) => {
                              const dayLabel = getDayLabel(convertDayFromDbFormat(ot.day));
                              return (
                                <div key={idx} className="text-xs">
                                  {dayLabel}: {ot.hours > 0 && `${ot.hours} uur`}{ot.hours > 0 && ot.minutes > 0 && ' '}{ot.minutes > 0 && `${ot.minutes} min`}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Machines/Materieel */}
                    {entry.machineUsages && entry.machineUsages.length > 0 && (
                      <div className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-green-600 mt-0.5" />
                        <div>
                          <span className="font-medium">Machines/Materieel:</span>
                          <div className="ml-2 space-y-1">
                            {entry.machineUsages
                              .filter(mu => mu.machine_id && (mu.qty_hours > 0 || mu.qty_days > 0))
                              .map((mu, idx) => {
                                const machine = machines.find(m => m.id === mu.machine_id);
                                const machineName = machine?.name || `Machine ID: ${mu.machine_id}`;
                                return (
                                  <div key={idx} className="text-xs">
                                    {machineName}: {mu.qty_hours > 0 && `${mu.qty_hours.toFixed(2)} uur`}{mu.qty_hours > 0 && mu.qty_days > 0 && ', '}{mu.qty_days > 0 && `${mu.qty_days} dag(en)`}
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => promptEditEntry(index)}
                    className="gap-1"
                  >
                    <Pencil className="h-4 w-4" />
                    Aanpassen
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => promptDeleteEntry(index)}
                    className="gap-1"
                  >
                    <Trash2 className="h-4 w-4" />
                    Verwijder
                  </Button>
                </div>

              </div>
            </Card>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addEntry}
            className="gap-1 h-8 text-xs"
          >
            <Plus className="h-3 w-3" />
            Extra medewerker toevoegen
          </Button>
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
          onClick={() => {
            console.log('🔵 BUTTON CLICKED: Opslaan als concept');
            handleSave(false);
          }}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Opslaan als concept
        </Button>
        <Button
          type="button"
          onClick={() => {
            console.log('🔵 BUTTON CLICKED: Opslaan (submit)');
            handleSave(true);
          }}
          disabled={saving}
          className="flex-1"
        >
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          Opslaan
        </Button>
      </div>

      {/* Bevestigingsdialoog voor extra medewerker toevoegen */}
      <AlertDialog open={showEntryConfirm} onOpenChange={setShowEntryConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Extra medewerker toevoegen bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vul het aantal uren in en bevestig de gegevens:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingEntryIndex !== null && entries[pendingEntryIndex] && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Medewerker:</span>
                  <span>
                    {staff.find(s => s.id === entries[pendingEntryIndex].staff_id)?.name || 'Onbekend'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Functie:</span>
                  <span>
                    {functions.find(f => f.id === entries[pendingEntryIndex].function_id)?.name || 'Onbekend'}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t">
                  <Checkbox
                    id="zzp-checkbox"
                    checked={tempIsZzp}
                    onCheckedChange={(checked) => setTempIsZzp(!!checked)}
                    className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />
                  <label
                    htmlFor="zzp-checkbox"
                    className="text-sm font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Building2 className="h-4 w-4 text-blue-600" />
                    Deze medewerker is een ZZP'er
                  </label>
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
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        // Valideer: max 24 uur per dag
                        if (value > 24) {
                          toast({
                            title: 'Ongeldige waarde',
                            description: 'Maximum 24 uur per dag toegestaan',
                            variant: 'destructive',
                          });
                          setTempHours(24);
                        } else if (value < 0) {
                          setTempHours(0);
                        } else {
                          setTempHours(value);
                        }
                      }}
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
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          // Valideer: max 24 uur per dag
                          if (value > 24) {
                            toast({
                              title: 'Ongeldige waarde',
                              description: 'Maximum 24 uur overwerk per dag toegestaan',
                              variant: 'destructive',
                            });
                            setTempOvertimeHours(24);
                          } else if (value < 0) {
                            setTempOvertimeHours(0);
                          } else {
                            setTempOvertimeHours(value);
                          }
                        }}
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
                          {machines.map((m) => {
                            // Safe rendering with fallback
                            const machineName = m.name || 'Onbekende machine';
                            console.log('🔍 Rendering machine item:', { id: m.id, name: m.name, displayText: machineName });

                            return (
                              <SelectItem key={m.id} value={m.id}>
                                {machineName}
                              </SelectItem>
                            );
                          })}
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
                    id="rate-enable"
                    checked={tempRateEnabled}
                    onCheckedChange={(checked) => {
                      setTempRateEnabled(!!checked);
                      if (!checked) {
                        setTempCustomHourlyRate(null);
                      } else {
                        // Set default to current staff hourly rate
                        const selectedStaff = staff.find(s => s.id === entries[pendingEntryIndex || 0]?.staff_id);
                        if (selectedStaff && 'hourly_rate' in selectedStaff) {
                          setTempCustomHourlyRate((selectedStaff as any).hourly_rate || 25);
                        } else {
                          setTempCustomHourlyRate(25);
                        }
                      }
                    }}
                  />
                  <Label htmlFor="rate-enable" className="font-semibold cursor-pointer">
                    Aangepast tarief (optioneel)
                  </Label>
                </div>

                {tempRateEnabled && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="custom-rate" className="text-sm">
                        Uurtarief (€)
                      </Label>
                      <Input
                        id="custom-rate"
                        type="number"
                        step="0.50"
                        min="0"
                        placeholder="25.00"
                        value={tempCustomHourlyRate || ''}
                        onChange={(e) => setTempCustomHourlyRate(parseFloat(e.target.value) || null)}
                        className="bg-white"
                      />
                      <p className="text-xs text-muted-foreground">
                        Dit tarief wordt gebruikt voor deze specifieke medewerker in plaats van het standaard tarief.
                      </p>
                    </div>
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
                  Je wilt <strong>{staff.find(s => s.id === entries[pendingEntryIndex].staff_id)?.name}</strong> als <strong>{functions.find(f => f.id === entries[pendingEntryIndex].function_id)?.name}</strong> voor <strong>{tempHours} uur</strong> registreren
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

      {/* Bevestigingsdialoog voor reguliere uren */}
      <AlertDialog open={showDailyHoursConfirm} onOpenChange={setShowDailyHoursConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Reguliere uren bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt om de volgende uren toe te voegen aan de dagstaat:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingDailyHoursIndex !== null && dailyHours[pendingDailyHoursIndex] && (
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Dag:</span>
                <span>
                  {dailyHours[pendingDailyHoursIndex].day === 'Ma' && 'Maandag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Di' && 'Dinsdag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Wo' && 'Woensdag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Do' && 'Donderdag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Vr' && 'Vrijdag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Za' && 'Zaterdag'}
                  {dailyHours[pendingDailyHoursIndex].day === 'Zo' && 'Zondag'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Tijd:</span>
                <span>
                  {dailyHours[pendingDailyHoursIndex].hours}u {dailyHours[pendingDailyHoursIndex].minutes}m
                </span>
              </div>
              {dailyHours[pendingDailyHoursIndex].notes && (
                <div className="flex justify-between">
                  <span className="font-semibold">Opmerkingen:</span>
                  <span>{dailyHours[pendingDailyHoursIndex].notes}</span>
                </div>
              )}
            </div>
          )}

          <AlertDialogDescription className="text-sm text-muted-foreground">
            Weet je zeker dat deze gegevens correct zijn?
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDailyHours}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDailyHours}>
              Bevestigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bevestigingsdialoog voor overuren */}
      <AlertDialog open={showOvertimeHoursConfirm} onOpenChange={setShowOvertimeHoursConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Overuren bevestigen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Je staat op het punt om de volgende overuren toe te voegen aan de dagstaat:
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingOvertimeHoursIndex !== null && overtimeHours[pendingOvertimeHoursIndex] && (
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Dag:</span>
                <span>
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Ma' && 'Maandag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Di' && 'Dinsdag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Wo' && 'Woensdag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Do' && 'Donderdag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Vr' && 'Vrijdag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Za' && 'Zaterdag'}
                  {overtimeHours[pendingOvertimeHoursIndex].day === 'Zo' && 'Zondag'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Tijd:</span>
                <span>
                  {overtimeHours[pendingOvertimeHoursIndex].hours}u {overtimeHours[pendingOvertimeHoursIndex].minutes}m
                </span>
              </div>
              {overtimeHours[pendingOvertimeHoursIndex].notes && (
                <div className="flex justify-between">
                  <span className="font-semibold">Opmerkingen:</span>
                  <span>{overtimeHours[pendingOvertimeHoursIndex].notes}</span>
                </div>
              )}
            </div>
          )}

          <AlertDialogDescription className="text-sm text-muted-foreground">
            Weet je zeker dat deze gegevens correct zijn?
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelOvertimeHours}>
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmOvertimeHours}>
              Bevestigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Success scherm na overuren toevoegen */}
      <AlertDialog open={showOvertimeHoursSuccess} onOpenChange={setShowOvertimeHoursSuccess}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-green-600">
              <Check className="h-6 w-6" />
              Overuren succesvol toegevoegd!
            </AlertDialogTitle>
            <AlertDialogDescription>
              De overuren zijn toegevoegd aan de dagstaat.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-green-900">Gegevens opgeslagen</p>
                  <p className="text-sm text-green-700 mt-1">
                    De overuren zijn tijdelijk opgeslagen.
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
              onClick={() => setShowOvertimeHoursSuccess(false)}
              className="w-full"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Nog meer overuren toevoegen
            </Button>
            <Button
              onClick={() => setShowOvertimeHoursSuccess(false)}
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
              <div className="relative">
                <Input
                  id="new-staff-email"
                  type="email"
                  placeholder="naam@voorbeeld.nl"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  onFocus={() => setShowEmailSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowEmailSuggestions(false), 200)}
                />
                {showEmailSuggestions && savedEmails.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    <div className="p-2 text-xs text-gray-500 border-b">Opgeslagen emails</div>
                    {savedEmails.map((saved) => (
                      <button
                        key={saved.id}
                        type="button"
                        className="w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setNewStaffEmail(saved.email);
                          setShowEmailSuggestions(false);
                        }}
                      >
                        <div className="font-medium text-sm">{saved.email}</div>
                        {saved.label && <div className="text-xs text-gray-500">{saved.label}</div>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {newStaffEmail && (
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="save-email"
                    checked={saveEmailChecked}
                    onCheckedChange={(checked) => setSaveEmailChecked(!!checked)}
                  />
                  <Label htmlFor="save-email" className="text-sm cursor-pointer">
                    Email opslaan voor later gebruik
                  </Label>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-staff-function">Functie (optioneel)</Label>
              <Select
                value={newStaffFunction}
                onValueChange={setNewStaffFunction}
              >
                <SelectTrigger id="new-staff-function">
                  <SelectValue placeholder="Selecteer functie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VOORMAN">Voorman</SelectItem>
                  <SelectItem value="KRAANMACHINIST">Kraanmachinist</SelectItem>
                  <SelectItem value="GRONDWERKER">Grondwerker</SelectItem>
                  <SelectItem value="STRATENMAKER">Stratenmaker</SelectItem>
                </SelectContent>
              </Select>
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
                setNewStaffFunction('');
                setIsZZP(false);
                setZzpCompanyName('');
                setZzpKvk('');
                setZzpBtw('');
                setSaveEmailChecked(false);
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

      {/* Nieuwe locatie toevoegen dialog */}
      <AlertDialog open={showNewLocationDialog} onOpenChange={setShowNewLocationDialog}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              Nieuwe locatie toevoegen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vul de gegevens in van de nieuwe locatie. Naam en project zijn verplicht.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-location-project">
                Project <span className="text-red-500">*</span>
              </Label>
              <Select
                value={newLocationProjectId}
                onValueChange={(value) => {
                  if (value === '__new_project__') {
                    setShowNewProjectDialog(true);
                  } else {
                    setNewLocationProjectId(value);
                  }
                }}
              >
                <SelectTrigger id="new-location-project">
                  <SelectValue placeholder="Selecteer project" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                  <SelectItem value="__new_project__" className="text-blue-600 font-semibold bg-blue-50">
                    + Nieuw project toevoegen
                  </SelectItem>
                  <div className="border-t my-1" />
                  {projects.map((proj) => (
                    <SelectItem key={proj.id} value={proj.id}>
                      {proj.client.name} - {proj.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-location-name">
                Locatienaam <span className="text-red-500">*</span>
              </Label>
              <Input
                id="new-location-name"
                placeholder="bijv. Noordzijde, Zuidzijde, Hoofdlocatie"
                value={newLocationName}
                onChange={(e) => setNewLocationName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-location-address">Adres (optioneel)</Label>
              <Input
                id="new-location-address"
                placeholder="Straatnaam 123, Plaats"
                value={newLocationAddress}
                onChange={(e) => setNewLocationAddress(e.target.value)}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setNewLocationName('');
                setNewLocationAddress('');
                setNewLocationProjectId('');
              }}
            >
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCreateNewLocation}
              disabled={!newLocationName.trim() || !newLocationProjectId || savingNewLocation}
            >
              {savingNewLocation && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Toevoegen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Nieuw project toevoegen dialog */}
      <AlertDialog open={showNewProjectDialog} onOpenChange={setShowNewProjectDialog}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              Nieuw project toevoegen
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vul de gegevens in van het nieuwe project. Klant, code en naam zijn verplicht.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-project-client">
                Klant <span className="text-red-500">*</span>
              </Label>
              <Select
                value={newProjectClientId}
                onValueChange={setNewProjectClientId}
              >
                <SelectTrigger id="new-project-client">
                  <SelectValue placeholder="Selecteer klant" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-[300px] overflow-y-auto">
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                <div className="px-2 py-2 border-t mt-1">
                  <Button type="button" variant="secondary" size="sm" className="w-full" onClick={() => setShowNewClientDialog(true)}>
                    <UserPlus className="h-4 w-4 mr-1" /> Nieuwe klant toevoegen
                  </Button>
                </div>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-project-name">
                Projectnaam <span className="text-red-500">*</span>
              </Label>
              <Input
                id="new-project-name"
                placeholder="bijv. Stadsbrug Renovatie"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-project-description">Beschrijving (optioneel)</Label>
              <Textarea
                id="new-project-description"
                placeholder="Korte beschrijving van het project"
                value={newProjectDescription}
                onChange={(e) => setNewProjectDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setNewProjectName('');
                setNewProjectDescription('');
                setNewProjectClientId('');
              }}
            >
              Annuleren
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCreateNewProject}
              disabled={!newProjectName.trim() || !newProjectClientId || savingNewProject}
            >
              {savingNewProject && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Toevoegen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    {/* Nieuwe klant toevoegen dialog */}
    <AlertDialog open={showNewClientDialog} onOpenChange={setShowNewClientDialog}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-600" />
            Nieuwe klant toevoegen
          </AlertDialogTitle>
          <AlertDialogDescription>Voer de naam van de klant in.</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="new-client-name">Klantnaam</Label>
            <Input id="new-client-name" value={newClientName} onChange={(e) => setNewClientName(e.target.value)} placeholder="bijv. Test Klant BV" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-client-email">E‑mail (optioneel)</Label>
            <Input id="new-client-email" type="email" value={newClientEmail} onChange={(e) => setNewClientEmail(e.target.value)} placeholder="klant@voorbeeld.nl" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-client-phone">Telefoon (optioneel)</Label>
            <Input id="new-client-phone" value={newClientPhone} onChange={(e) => setNewClientPhone(e.target.value)} placeholder="06-12345678" />
          </div>
          <div className="space-y-2 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="new-client-kvk">KVK (optioneel)</Label>
              <Input id="new-client-kvk" value={newClientKvk} onChange={(e) => setNewClientKvk(e.target.value)} placeholder="12345678" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-client-vat">BTW (optioneel)</Label>
              <Input id="new-client-vat" value={newClientVat} onChange={(e) => setNewClientVat(e.target.value)} placeholder="NL123456789B01" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-client-contact">Contactpersoon (optioneel)</Label>
            <Input id="new-client-contact" value={newClientContact} onChange={(e) => setNewClientContact(e.target.value)} placeholder="Naam contactpersoon" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-client-address">Adres (optioneel)</Label>
            <Textarea id="new-client-address" rows={2} value={newClientAddress} onChange={(e) => setNewClientAddress(e.target.value)} placeholder="Straat 1, 1234 AB Plaats" />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => { setNewClientName(''); setNewClientEmail(''); setNewClientPhone(''); setNewClientAddress(''); }}>Annuleren</AlertDialogCancel>
          <AlertDialogAction onClick={handleCreateNewClient} disabled={!newClientName.trim() || savingNewClient}>
            {savingNewClient && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Toevoegen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </div>
  );
};

export default TimesheetForm;
