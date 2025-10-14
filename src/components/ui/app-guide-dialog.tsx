import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  HelpCircle,
  CheckCircle2,
  Clock,
  FileText,
  Users,
  DollarSign,
  Sparkles,
  Calendar,
  ClipboardList,
  Receipt,
  Wallet,
  LayoutDashboard,
  ChevronRight
} from 'lucide-react';

interface FeatureHighlight {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge?: string;
  action?: string; // Tab value or anchor to navigate to
}

interface AppGuideDialogProps {
  variant?: 'foreman' | 'office';
  className?: string;
  onNavigate?: (target: string) => void; // Callback to handle navigation
}

const AppGuideDialog = ({ variant = 'foreman', className, onNavigate }: AppGuideDialogProps) => {
  const [open, setOpen] = useState(false);

  const foremanFeatures: FeatureHighlight[] = [
    {
      icon: <Calendar className="h-5 w-5 text-blue-600" />,
      title: 'Dagstaat Registratie',
      description: 'Registreer eenvoudig uren per medewerker en materieel per locatie. Alle data wordt real-time opgeslagen.',
      badge: 'Kern functie',
      action: 'new'
    },
    {
      icon: <Clock className="h-5 w-5 text-green-600" />,
      title: 'Uren Tracking',
      description: 'Houd gewerkte uren bij met automatische validatie (max 24 uur per dag). Ondersteunt reguliere uren en overuren.',
      badge: 'Nieuw',
      action: 'new'
    },
    {
      icon: <FileText className="h-5 w-5 text-purple-600" />,
      title: 'Overzicht & Geschiedenis',
      description: 'Bekijk alle ingediende dagstaten en bewerk indien nodig. Filter op datum en status.',
      action: 'history'
    },
    {
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      title: 'Status Tracking',
      description: 'Volg de status van je dagstaten: concept, ingediend, goedgekeurd of afgekeurd.',
      action: 'history'
    }
  ];

  const officeFeatures: FeatureHighlight[] = [
    {
      icon: <LayoutDashboard className="h-5 w-5 text-blue-600" />,
      title: 'Dashboard Overzicht',
      description: 'Krijg real-time inzicht in openstaande dagstaten, goedkeuringen en financiële statistieken.',
      badge: 'Essentieel',
      action: 'dashboard'
    },
    {
      icon: <ClipboardList className="h-5 w-5 text-indigo-600" />,
      title: 'Dagstaten Beheer',
      description: 'Bekijk, controleer en keur dagstaten van voormannen goed of af. Met uitgebreide filter- en zoekopties.',
      badge: 'Kern functie',
      action: 'timesheets'
    },
    {
      icon: <Receipt className="h-5 w-5 text-purple-600" />,
      title: 'Afrekenstaten Generator',
      description: 'Genereer automatisch wekelijkse afrekenstaten per project op basis van goedgekeurde dagstaten.',
      badge: 'Nieuw',
      action: 'statements'
    },
    {
      icon: <Wallet className="h-5 w-5 text-green-600" />,
      title: 'ZZP Factuur Beheer',
      description: 'Beheer, goedkeur en markeer ZZP facturen als betaald. Inclusief status tracking en notificaties.',
      action: 'zzp'
    },
    {
      icon: <DollarSign className="h-5 w-5 text-amber-600" />,
      title: 'Tarieven Beheer',
      description: 'Beheer uurtarieven per functie en dagtarieven voor materieel. Automatische berekeningen in dagstaten.',
      action: 'rates'
    },
    {
      icon: <Users className="h-5 w-5 text-teal-600" />,
      title: 'Personeel Overzicht',
      description: 'Beheer medewerkers en ZZP\'ers. Toekomstige uitbreiding met contracten en documenten.',
      badge: 'Binnenkort',
      action: 'staff'
    }
  ];

  const features = variant === 'foreman' ? foremanFeatures : officeFeatures;

  const title = variant === 'foreman'
    ? 'Voorman App - Uitleg & Mogelijkheden'
    : 'Kantoorportaal - Uitleg & Mogelijkheden';

  const description = variant === 'foreman'
    ? 'De Voorman App helpt je bij het efficiënt registreren van dagstaten. Hieronder vind je een overzicht van alle mogelijkheden.'
    : 'Het Kantoorportaal biedt complete controle over dagstaten, facturatie en personeel. Hieronder vind je een overzicht van alle mogelijkheden.';

  const handleFeatureClick = (action?: string) => {
    if (action && onNavigate) {
      onNavigate(action);
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={className}
          aria-label="Open uitleg en app mogelijkheden"
        >
          <HelpCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          Uitleg
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" aria-hidden="true" />
            <DialogTitle className="text-2xl">{title}</DialogTitle>
          </div>
          <DialogDescription className="text-base pt-2">
            {description}
          </DialogDescription>
        </DialogHeader>

        <Separator className="my-4" />

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span className="font-medium">Belangrijkste Functies</span>
          </div>

          {features.map((feature, index) => (
            <button
              key={index}
              onClick={() => handleFeatureClick(feature.action)}
              className="group relative w-full rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              aria-label={`Navigeer naar ${feature.title}`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-1 flex-shrink-0 rounded-full bg-primary/10 p-2">
                  {feature.icon}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    {feature.badge && (
                      <Badge variant="secondary" className="text-xs">
                        {feature.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
                <ChevronRight className="mt-2 h-5 w-5 flex-shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>

        <Separator className="my-4" />

        <div className="rounded-lg bg-primary/5 p-4 border border-primary/20">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-full bg-primary/20 p-1.5">
              <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="text-sm font-semibold text-foreground">
                Hulp Nodig?
              </h4>
              <p className="text-xs text-muted-foreground">
                Neem contact op met de IT-afdeling voor vragen of technische ondersteuning bij het gebruik van de applicatie.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={() => setOpen(false)} className="min-w-24">
            Sluiten
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AppGuideDialog;
