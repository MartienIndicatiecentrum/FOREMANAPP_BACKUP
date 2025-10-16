import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Loader2,
  Building2,
  UserCheck,
  Search
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

interface Staff {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  employee_number: string | null;
  functie: string | null;
  active: boolean | null;
  external: boolean | null;
  zzp: string | null;
  zzp_company_name: string | null;
  zzp_kvk: string | null;
  zzp_btw: string | null;
  user_id: string | null;
  created_at: string | null;
}

const StaffManagement = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'employee' | 'zzp'>('all');

  // Form state
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    employee_number: '',
    functie: 'GRONDWERKER',
    active: true,
    external: false,
    zzp: '',
    zzp_company_name: '',
    zzp_kvk: '',
    zzp_btw: '',
  });

  const [isZZP, setIsZZP] = useState(false);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('full_name', { ascending: true });

      if (error) throw error;
      if (data) setStaff(data);
    } catch (error) {
      console.error('Error fetching staff:', error);
      toast({
        title: 'Fout bij laden',
        description: 'Kon personeel niet laden',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (staffMember: Staff) => {
    setSelectedStaff(staffMember);
    setIsZZP(staffMember.zzp === 'true'); // Explicitly check for 'true' string
    setFormData({
      full_name: staffMember.full_name,
      email: staffMember.email || '',
      phone: staffMember.phone || '',
      employee_number: staffMember.employee_number || '',
      functie: staffMember.functie || 'GRONDWERKER',
      active: staffMember.active ?? true,
      external: staffMember.external ?? false,
      zzp: staffMember.zzp || '',
      zzp_company_name: staffMember.zzp_company_name || '',
      zzp_kvk: staffMember.zzp_kvk || '',
      zzp_btw: staffMember.zzp_btw || '',
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setSelectedStaff(null);
    setIsZZP(false);
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      employee_number: '',
      functie: 'GRONDWERKER',
      active: true,
      external: false,
      zzp: '',
      zzp_company_name: '',
      zzp_kvk: '',
      zzp_btw: '',
    });
    setEditDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.full_name.trim()) {
      toast({
        title: 'Validatiefout',
        description: 'Naam is verplicht',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const dataToSave: any = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        employee_number: formData.employee_number.trim() || null,
        functie: formData.functie,
        active: formData.active,
        external: formData.external,
      };

      // Only include ZZP fields if isZZP is true
      if (isZZP) {
        dataToSave.zzp = 'true'; // Set to 'true' to indicate this is a ZZP'er (matches migration expectations)
        dataToSave.zzp_company_name = formData.zzp_company_name.trim() || null;
        dataToSave.zzp_kvk = formData.zzp_kvk.trim() || null;
        dataToSave.zzp_btw = formData.zzp_btw.trim() || null;
      } else {
        dataToSave.zzp = 'false'; // Set to 'false' for non-ZZP employees (consistent with database schema)
        dataToSave.zzp_company_name = null;
        dataToSave.zzp_kvk = null;
        dataToSave.zzp_btw = null;
      }

      let error;
      if (selectedStaff) {
        // Update existing
        const result = await supabase
          .from('staff')
          .update(dataToSave)
          .eq('id', selectedStaff.id);
        error = result.error;
      } else {
        // Insert new
        const result = await supabase
          .from('staff')
          .insert(dataToSave);
        error = result.error;
      }

      if (error) throw error;

      toast({
        title: selectedStaff ? 'Medewerker bijgewerkt' : 'Medewerker toegevoegd',
        description: selectedStaff
          ? 'De medewerker is succesvol bijgewerkt'
          : 'De medewerker is succesvol toegevoegd',
      });

      fetchStaff();
      setEditDialogOpen(false);
    } catch (error: any) {
      console.error('Error saving staff:', error);
      toast({
        title: 'Fout bij opslaan',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (staffMember: Staff) => {
    if (!confirm(`Weet je zeker dat je ${staffMember.full_name} wilt verwijderen?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('staff')
        .delete()
        .eq('id', staffMember.id);

      if (error) throw error;

      toast({
        title: 'Medewerker verwijderd',
        description: 'De medewerker is succesvol verwijderd',
      });

      fetchStaff();
    } catch (error: any) {
      console.error('Error deleting staff:', error);
      toast({
        title: 'Fout bij verwijderen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (staffMember: Staff) => {
    try {
      const { error } = await supabase
        .from('staff')
        .update({ active: !staffMember.active })
        .eq('id', staffMember.id);

      if (error) throw error;

      toast({
        title: staffMember.active ? 'Medewerker gedeactiveerd' : 'Medewerker geactiveerd',
        description: `${staffMember.full_name} is nu ${staffMember.active ? 'inactief' : 'actief'}`,
      });

      fetchStaff();
    } catch (error: any) {
      console.error('Error toggling active:', error);
      toast({
        title: 'Fout bij wijzigen status',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const filteredStaff = staff.filter(member => {
    // Type filter - explicitly check for 'true' string since zzp is stored as 'true'/'false' string
    const isZZP = member.zzp === 'true';
    if (filterType === 'employee' && isZZP) return false;
    if (filterType === 'zzp' && !isZZP) return false;

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const matchesName = member.full_name.toLowerCase().includes(search);
      const matchesEmail = member.email?.toLowerCase().includes(search);
      const matchesCompany = member.zzp_company_name?.toLowerCase().includes(search);
      if (!matchesName && !matchesEmail && !matchesCompany) return false;
    }

    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Personeel Overzicht</h3>
          <p className="text-sm text-muted-foreground">Beheer medewerkers en ZZP'ers</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Medewerker Toevoegen
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 bg-muted/30">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Zoeken</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Naam, email of bedrijfsnaam..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Type</Label>
            <div className="flex gap-2">
              <Button
                variant={filterType === 'all' ? 'default' : 'outline'}
                onClick={() => setFilterType('all')}
                className="flex-1"
              >
                Alle
              </Button>
              <Button
                variant={filterType === 'employee' ? 'default' : 'outline'}
                onClick={() => setFilterType('employee')}
                className="flex-1"
              >
                Werknemers
              </Button>
              <Button
                variant={filterType === 'zzp' ? 'default' : 'outline'}
                onClick={() => setFilterType('zzp')}
                className="flex-1"
              >
                ZZP'ers
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Staff List */}
      {filteredStaff.length === 0 ? (
        <Card className="p-8">
          <div className="text-center text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Geen medewerkers gevonden</p>
          </div>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Bedrijfsnaam</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefoon</TableHead>
                <TableHead>Functie</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[150px]">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStaff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    {member.full_name}
                  </TableCell>
                  <TableCell>
                    {member.zzp === 'true' ? (
                      <Badge variant="default" className="gap-1">
                        <Building2 className="h-3 w-3" />
                        ZZP
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <UserCheck className="h-3 w-3" />
                        Werknemer
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {member.zzp_company_name || '-'}
                  </TableCell>
                  <TableCell>
                    {member.email || '-'}
                  </TableCell>
                  <TableCell>
                    {member.phone || '-'}
                  </TableCell>
                  <TableCell>
                    {member.functie || '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.active ? 'default' : 'secondary'}>
                      {member.active ? 'Actief' : 'Inactief'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(member)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleActive(member)}
                      >
                        {member.active ? (
                          <X className="h-4 w-4" />
                        ) : (
                          <UserCheck className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(member)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit/Add Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedStaff ? 'Medewerker Bewerken' : 'Medewerker Toevoegen'}
            </DialogTitle>
            <DialogDescription>
              {selectedStaff
                ? 'Wijzig de gegevens van de medewerker'
                : 'Voeg een nieuwe medewerker of ZZP\'er toe'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h4 className="font-semibold">Basisgegevens</h4>

              <div className="space-y-2">
                <Label>Volledige Naam *</Label>
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Bijv. Jan de Vries"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="jan@example.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Telefoon</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="06-12345678"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Personeelsnummer</Label>
                  <Input
                    value={formData.employee_number}
                    onChange={(e) => setFormData({ ...formData, employee_number: e.target.value })}
                    placeholder="EMP-001"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Functie</Label>
                  <Input
                    value={formData.functie}
                    onChange={(e) => setFormData({ ...formData, functie: e.target.value })}
                    placeholder="GRONDWERKER"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Actief</Label>
                  <p className="text-sm text-muted-foreground">
                    Medewerker is actief in dienst
                  </p>
                </div>
                <Switch
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                />
              </div>
            </div>

            <Separator />

            {/* ZZP Information */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Dit is een ZZP'er
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Schakel dit in als deze persoon als ZZP'er werkt
                  </p>
                </div>
                <Switch
                  checked={isZZP}
                  onCheckedChange={setIsZZP}
                />
              </div>

              {isZZP && (
                <div className="space-y-4 pl-6 border-l-2 border-primary/20">
                  <div className="space-y-2">
                    <Label>Bedrijfsnaam</Label>
                    <Input
                      value={formData.zzp_company_name}
                      onChange={(e) => setFormData({ ...formData, zzp_company_name: e.target.value })}
                      placeholder="De Vries Grondwerk B.V."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>KVK Nummer</Label>
                      <Input
                        value={formData.zzp_kvk}
                        onChange={(e) => setFormData({ ...formData, zzp_kvk: e.target.value })}
                        placeholder="12345678"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>BTW Nummer</Label>
                      <Input
                        value={formData.zzp_btw}
                        onChange={(e) => setFormData({ ...formData, zzp_btw: e.target.value })}
                        placeholder="NL123456789B01"
                      />
                    </div>
                  </div>

                  <div className="bg-muted p-3 rounded-md">
                    <p className="text-sm text-muted-foreground">
                      <strong>Let op:</strong> Uren van ZZP'ers worden apart geregistreerd
                      en kunnen worden gebruikt voor het genereren van ZZP facturen.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
              >
                Annuleren
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
              >
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Save className="mr-2 h-4 w-4" />
                {selectedStaff ? 'Opslaan' : 'Toevoegen'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffManagement;
