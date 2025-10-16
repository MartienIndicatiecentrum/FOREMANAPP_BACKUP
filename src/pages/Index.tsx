import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { HardHat, ArrowRight, Building2, ClipboardList, Loader2, FileCheck } from 'lucide-react';

const Index = () => {
  const { user, userRole, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  useEffect(() => {
    if (!loading && user && userRole) {
      // Auto-redirect based on role
      if (userRole === 'FOREMAN') {
        navigate('/foreman');
      } else if (userRole === 'OFFICE' || userRole === 'ADMIN') {
        navigate('/office');
      }
    }
  }, [user, userRole, loading, navigate]);

  // Add timeout for loading state (10 seconds)
  useEffect(() => {
    if (loading) {
      const timeout = setTimeout(() => {
        setLoadingTimeout(true);
      }, 10000); // 10 seconds

      return () => clearTimeout(timeout);
    } else {
      setLoadingTimeout(false);
    }
  }, [loading]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" aria-label="Laden..." role="status" />
          <span className="sr-only">Laden...</span>
          {loadingTimeout && (
            <div className="mt-4 max-w-md">
              <p className="text-sm text-muted-foreground mb-4">
                Het laden duurt langer dan verwacht...
              </p>
              <div className="flex gap-2 justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.reload()}
                  aria-label="Pagina herladen"
                >
                  Probeer opnieuw
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/auth')}
                  aria-label="Naar inlogpagina"
                >
                  Naar inlogpagina
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
        {/* Skip to main content link for keyboard navigation */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg"
        >
          Spring naar hoofdinhoud
        </a>

        <main id="main-content" className="text-center max-w-2xl px-4">
          <div className="flex items-center justify-center mb-8 gap-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-primary to-primary-hover shadow-strong" aria-hidden="true">
              <HardHat className="h-12 w-12 text-primary-foreground" aria-hidden="true" />
            </div>
          </div>
          
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            BouwApp
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Professioneel tijdregistratie en facturatie systeem voor de bouw
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 max-w-5xl mx-auto" role="list">
            <button
              onClick={() => navigate('/auth?mode=foreman')}
              className="p-6 rounded-lg bg-card border shadow-soft hover:shadow-medium hover:border-primary/50 transition-all cursor-pointer text-center group"
              role="listitem"
              aria-label="Inloggen als voorman"
            >
              <ClipboardList className="h-8 w-8 text-primary mb-3 mx-auto group-hover:scale-110 transition-transform" aria-hidden="true" />
              <h3 className="font-semibold mb-2">Voorman App</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Snel dagstaten invullen per locatie
              </p>
              <div className="flex items-center justify-center gap-2 text-primary text-sm font-medium">
                Inloggen
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </button>
            <button
              onClick={() => navigate('/auth?mode=office')}
              className="p-6 rounded-lg bg-card border shadow-soft hover:shadow-medium hover:border-accent/50 transition-all cursor-pointer text-center group"
              role="listitem"
              aria-label="Inloggen voor kantoor"
            >
              <Building2 className="h-8 w-8 text-accent mb-3 mx-auto group-hover:scale-110 transition-transform" aria-hidden="true" />
              <h3 className="font-semibold mb-2">Kantoor Portaal</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Beheer tarieven en facturatie
              </p>
              <div className="flex items-center justify-center gap-2 text-accent text-sm font-medium">
                Inloggen
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </button>
            <button
              onClick={() => navigate('/portal/login')}
              className="p-6 rounded-lg bg-card border shadow-soft hover:shadow-medium hover:border-green-500/50 transition-all cursor-pointer text-center group"
              role="listitem"
              aria-label="Inloggen voor klanten"
            >
              <FileCheck className="h-8 w-8 text-green-600 mb-3 mx-auto group-hover:scale-110 transition-transform" aria-hidden="true" />
              <h3 className="font-semibold mb-2">Klantportaal</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Opdrachtbonnen goedkeuren
              </p>
              <div className="flex items-center justify-center gap-2 text-green-600 text-sm font-medium">
                Inloggen
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
      <main className="text-center max-w-md" role="alert" aria-live="polite">
        <div className="mb-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
          <h2 className="text-lg font-semibold text-destructive mb-2">Geen toegang</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Er is geen rol toegewezen aan je account. Dit kan betekenen dat:
          </p>
          <ul className="text-sm text-muted-foreground text-left list-disc list-inside space-y-1 mb-4">
            <li>Je account nog moet worden goedgekeurd</li>
            <li>Er een probleem is met de configuratie</li>
            <li>Je rol is verwijderd</li>
          </ul>
          <p className="text-sm text-muted-foreground">
            Neem contact op met de beheerder om toegang te krijgen.
          </p>
        </div>
        <div className="flex gap-2 justify-center">
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="mt-2"
            aria-label="Probeer opnieuw"
          >
            Probeer opnieuw
          </Button>
          <Button
            variant="outline"
            onClick={signOut}
            className="mt-2"
            aria-label="Uitloggen en terug naar inlogpagina"
          >
            Uitloggen
          </Button>
        </div>
      </main>
    </div>
  );
};

export default Index;
