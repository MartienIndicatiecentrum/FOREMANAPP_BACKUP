import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  Save,
  Upload,
  FileText,
  Palette,
  DollarSign,
  Settings,
  Eye,
  Building2
} from 'lucide-react';

interface PDFConfig {
  id: string;
  company_name: string;
  company_logo_url: string | null;
  company_address: string | null;
  company_phone: string | null;
  company_email: string | null;
  company_website: string | null;
  header_color: string;
  accent_color: string;
  text_color: string;
  title_font_size: number;
  header_font_size: number;
  body_font_size: number;
  small_font_size: number;
  regular_hourly_rate: number;
  zzp_hourly_rate: number;
  overtime_multiplier: number;
  weekend_multiplier: number;
  pdf_title: string;
  worker_section_title: string;
  equipment_section_title: string;
  total_section_title: string;
  notes_section_title: string;
  label_client: string;
  label_project: string;
  label_location: string;
  label_status: string;
  label_function: string;
  label_hours: string;
  label_break: string;
  label_rate: string;
  label_cost: string;
  label_overtime: string;
  label_notes: string;
  label_total_hours: string;
  label_total_cost: string;
  status_draft: string;
  status_submitted: string;
  status_locked: string;
  show_footer: boolean;
  footer_text: string | null;
  show_page_numbers: boolean;
  show_rates: boolean;
  show_costs: boolean;
  show_break_minutes: boolean;
  show_overtime: boolean;
  show_zzp_badge: boolean;
}

const PDFSettings = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [config, setConfig] = useState<PDFConfig | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('pdf_configuration')
        .select('*')
        .single();

      if (error) throw error;
      setConfig(data);
    } catch (error: any) {
      console.error('Error fetching PDF config:', error);
      toast({
        title: 'Fout bij laden',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('pdf_configuration')
        .update(config)
        .eq('id', config.id);

      if (error) throw error;

      toast({
        title: 'Instellingen opgeslagen',
        description: 'PDF instellingen zijn succesvol bijgewerkt',
      });
    } catch (error: any) {
      console.error('Error saving PDF config:', error);
      toast({
        title: 'Fout bij opslaan',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !config) return;

    setUploading(true);
    try {
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${Date.now()}.${fileExt}`;
      const filePath = `company-logos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('public')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('public')
        .getPublicUrl(filePath);

      // Update config
      setConfig({ ...config, company_logo_url: publicUrl });

      toast({
        title: 'Logo geüpload',
        description: 'Het bedrijfslogo is succesvol geüpload',
      });
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast({
        title: 'Fout bij uploaden',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!config) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Geen PDF configuratie gevonden</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">PDF Instellingen</h2>
          <p className="text-muted-foreground">Pas het uiterlijk en de inhoud van PDF dagstaten aan</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Opslaan...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Opslaan
            </>
          )}
        </Button>
      </div>

      <Tabs defaultValue="company" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="company">
            <Building2 className="h-4 w-4 mr-2" />
            Bedrijf
          </TabsTrigger>
          <TabsTrigger value="styling">
            <Palette className="h-4 w-4 mr-2" />
            Kleuren
          </TabsTrigger>
          <TabsTrigger value="rates">
            <DollarSign className="h-4 w-4 mr-2" />
            Tarieven
          </TabsTrigger>
          <TabsTrigger value="text">
            <FileText className="h-4 w-4 mr-2" />
            Teksten
          </TabsTrigger>
          <TabsTrigger value="visibility">
            <Eye className="h-4 w-4 mr-2" />
            Zichtbaarheid
          </TabsTrigger>
        </TabsList>

        {/* Company Information Tab */}
        <TabsContent value="company" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bedrijfsinformatie</CardTitle>
              <CardDescription>Deze informatie wordt getoond in de PDF header</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Bedrijfsnaam</Label>
                <Input
                  id="company-name"
                  value={config.company_name}
                  onChange={(e) => setConfig({ ...config, company_name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo">Bedrijfslogo</Label>
                <div className="flex items-center gap-4">
                  {config.company_logo_url && (
                    <img
                      src={config.company_logo_url}
                      alt="Company Logo"
                      className="h-20 w-20 object-contain border rounded"
                    />
                  )}
                  <div className="flex-1">
                    <Input
                      id="logo"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploading}
                    />
                    {uploading && <p className="text-sm text-muted-foreground mt-1">Uploaden...</p>}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="address">Adres</Label>
                <Textarea
                  id="address"
                  value={config.company_address || ''}
                  onChange={(e) => setConfig({ ...config, company_address: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefoon</Label>
                  <Input
                    id="phone"
                    value={config.company_phone || ''}
                    onChange={(e) => setConfig({ ...config, company_phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={config.company_email || ''}
                    onChange={(e) => setConfig({ ...config, company_email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  value={config.company_website || ''}
                  onChange={(e) => setConfig({ ...config, company_website: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Styling Tab */}
        <TabsContent value="styling" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Kleuren & Lettertypen</CardTitle>
              <CardDescription>Pas de visuele stijl van de PDF aan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="header-color">Header Kleur</Label>
                  <div className="flex gap-2">
                    <Input
                      id="header-color"
                      type="color"
                      value={config.header_color}
                      onChange={(e) => setConfig({ ...config, header_color: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={config.header_color}
                      onChange={(e) => setConfig({ ...config, header_color: e.target.value })}
                      placeholder="#2563eb"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accent-color">Accent Kleur</Label>
                  <div className="flex gap-2">
                    <Input
                      id="accent-color"
                      type="color"
                      value={config.accent_color}
                      onChange={(e) => setConfig({ ...config, accent_color: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={config.accent_color}
                      onChange={(e) => setConfig({ ...config, accent_color: e.target.value })}
                      placeholder="#3b82f6"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="text-color">Tekst Kleur</Label>
                  <div className="flex gap-2">
                    <Input
                      id="text-color"
                      type="color"
                      value={config.text_color}
                      onChange={(e) => setConfig({ ...config, text_color: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={config.text_color}
                      onChange={(e) => setConfig({ ...config, text_color: e.target.value })}
                      placeholder="#1f2937"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title-size">Titel Grootte</Label>
                  <Input
                    id="title-size"
                    type="number"
                    value={config.title_font_size}
                    onChange={(e) => setConfig({ ...config, title_font_size: parseInt(e.target.value) })}
                    min="12"
                    max="24"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="header-size">Header Grootte</Label>
                  <Input
                    id="header-size"
                    type="number"
                    value={config.header_font_size}
                    onChange={(e) => setConfig({ ...config, header_font_size: parseInt(e.target.value) })}
                    min="10"
                    max="18"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="body-size">Tekst Grootte</Label>
                  <Input
                    id="body-size"
                    type="number"
                    value={config.body_font_size}
                    onChange={(e) => setConfig({ ...config, body_font_size: parseInt(e.target.value) })}
                    min="8"
                    max="14"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="small-size">Klein Tekst</Label>
                  <Input
                    id="small-size"
                    type="number"
                    value={config.small_font_size}
                    onChange={(e) => setConfig({ ...config, small_font_size: parseInt(e.target.value) })}
                    min="6"
                    max="12"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rates Tab */}
        <TabsContent value="rates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Uurtarieven & Toeslagen</CardTitle>
              <CardDescription>Configureer de tarieven die worden gebruikt in de PDF</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="regular-rate">Regulier Uurtarief (€)</Label>
                  <Input
                    id="regular-rate"
                    type="number"
                    step="0.01"
                    value={config.regular_hourly_rate}
                    onChange={(e) => setConfig({ ...config, regular_hourly_rate: parseFloat(e.target.value) })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zzp-rate">ZZP Uurtarief (€)</Label>
                  <Input
                    id="zzp-rate"
                    type="number"
                    step="0.01"
                    value={config.zzp_hourly_rate}
                    onChange={(e) => setConfig({ ...config, zzp_hourly_rate: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="overtime-mult">Overuren Toeslag (x)</Label>
                  <Input
                    id="overtime-mult"
                    type="number"
                    step="0.1"
                    value={config.overtime_multiplier}
                    onChange={(e) => setConfig({ ...config, overtime_multiplier: parseFloat(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Bijvoorbeeld: 1.5 = 150% van het normale tarief
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weekend-mult">Weekend Toeslag (x)</Label>
                  <Input
                    id="weekend-mult"
                    type="number"
                    step="0.1"
                    value={config.weekend_multiplier}
                    onChange={(e) => setConfig({ ...config, weekend_multiplier: parseFloat(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Bijvoorbeeld: 2.0 = 200% van het normale tarief
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Text Templates Tab */}
        <TabsContent value="text" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tekstsjablonen</CardTitle>
              <CardDescription>Pas alle teksten en labels in de PDF aan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pdf-title">PDF Titel</Label>
                <Input
                  id="pdf-title"
                  value={config.pdf_title}
                  onChange={(e) => setConfig({ ...config, pdf_title: e.target.value })}
                />
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="worker-title">Medewerkers Sectie</Label>
                  <Input
                    id="worker-title"
                    value={config.worker_section_title}
                    onChange={(e) => setConfig({ ...config, worker_section_title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="equipment-title">Materieel Sectie</Label>
                  <Input
                    id="equipment-title"
                    value={config.equipment_section_title}
                    onChange={(e) => setConfig({ ...config, equipment_section_title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="total-title">Totaal Sectie</Label>
                  <Input
                    id="total-title"
                    value={config.total_section_title}
                    onChange={(e) => setConfig({ ...config, total_section_title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes-title">Opmerkingen Sectie</Label>
                  <Input
                    id="notes-title"
                    value={config.notes_section_title}
                    onChange={(e) => setConfig({ ...config, notes_section_title: e.target.value })}
                  />
                </div>
              </div>

              <Separator />

              <h4 className="font-semibold">Labels</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="label-client">Klant</Label>
                  <Input
                    id="label-client"
                    value={config.label_client}
                    onChange={(e) => setConfig({ ...config, label_client: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label-project">Project</Label>
                  <Input
                    id="label-project"
                    value={config.label_project}
                    onChange={(e) => setConfig({ ...config, label_project: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label-location">Locatie</Label>
                  <Input
                    id="label-location"
                    value={config.label_location}
                    onChange={(e) => setConfig({ ...config, label_location: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label-function">Functie</Label>
                  <Input
                    id="label-function"
                    value={config.label_function}
                    onChange={(e) => setConfig({ ...config, label_function: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label-hours">Uren</Label>
                  <Input
                    id="label-hours"
                    value={config.label_hours}
                    onChange={(e) => setConfig({ ...config, label_hours: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label-rate">Tarief</Label>
                  <Input
                    id="label-rate"
                    value={config.label_rate}
                    onChange={(e) => setConfig({ ...config, label_rate: e.target.value })}
                  />
                </div>
              </div>

              <Separator />

              <h4 className="font-semibold">Status Labels</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status-draft">Concept</Label>
                  <Input
                    id="status-draft"
                    value={config.status_draft}
                    onChange={(e) => setConfig({ ...config, status_draft: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status-submitted">Opgeslagen</Label>
                  <Input
                    id="status-submitted"
                    value={config.status_submitted}
                    onChange={(e) => setConfig({ ...config, status_submitted: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status-locked">Goedgekeurd</Label>
                  <Input
                    id="status-locked"
                    value={config.status_locked}
                    onChange={(e) => setConfig({ ...config, status_locked: e.target.value })}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="footer-text">Footer Tekst</Label>
                <Textarea
                  id="footer-text"
                  value={config.footer_text || ''}
                  onChange={(e) => setConfig({ ...config, footer_text: e.target.value })}
                  rows={2}
                  placeholder="Bijvoorbeeld: Dit document is automatisch gegenereerd"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Visibility Tab */}
        <TabsContent value="visibility" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Zichtbaarheid Instellingen</CardTitle>
              <CardDescription>Kies welke elementen worden getoond in de PDF</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-rates">Toon Uurtarieven</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon de uurtarieven bij elke medewerker
                  </p>
                </div>
                <Switch
                  id="show-rates"
                  checked={config.show_rates}
                  onCheckedChange={(checked) => setConfig({ ...config, show_rates: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-costs">Toon Kosten</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon de berekende kosten per medewerker en totaal
                  </p>
                </div>
                <Switch
                  id="show-costs"
                  checked={config.show_costs}
                  onCheckedChange={(checked) => setConfig({ ...config, show_costs: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-break">Toon Pauze Minuten</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon het aantal pauze minuten per medewerker
                  </p>
                </div>
                <Switch
                  id="show-break"
                  checked={config.show_break_minutes}
                  onCheckedChange={(checked) => setConfig({ ...config, show_break_minutes: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-overtime">Toon Overuren</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon overuren informatie indien aanwezig
                  </p>
                </div>
                <Switch
                  id="show-overtime"
                  checked={config.show_overtime}
                  onCheckedChange={(checked) => setConfig({ ...config, show_overtime: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-zzp">Toon ZZP Badge</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon ZZP indicator bij freelance medewerkers
                  </p>
                </div>
                <Switch
                  id="show-zzp"
                  checked={config.show_zzp_badge}
                  onCheckedChange={(checked) => setConfig({ ...config, show_zzp_badge: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-footer">Toon Footer</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon footer met custom tekst onderaan elke pagina
                  </p>
                </div>
                <Switch
                  id="show-footer"
                  checked={config.show_footer}
                  onCheckedChange={(checked) => setConfig({ ...config, show_footer: checked })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="show-pages">Toon Paginanummers</Label>
                  <p className="text-sm text-muted-foreground">
                    Toon paginanummers in de footer
                  </p>
                </div>
                <Switch
                  id="show-pages"
                  checked={config.show_page_numbers}
                  onCheckedChange={(checked) => setConfig({ ...config, show_page_numbers: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PDFSettings;
