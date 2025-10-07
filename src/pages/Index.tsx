import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { HardHat, ArrowRight, Building2, ClipboardList, Loader2 } from 'lucide-react';

const Index = () => {
  const { user, userRole, loading } = useAuth();
  const navigate = useNavigate();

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
        <div className="text-center max-w-2xl px-4">
          <div className="flex items-center justify-center mb-8 gap-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-primary to-primary-hover shadow-strong">
              <HardHat className="h-12 w-12 text-primary-foreground" />
            </div>
          </div>
          
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            BouwApp
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Professioneel tijdregistratie en facturatie systeem voor de bouw
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 max-w-lg mx-auto">
            <div className="p-6 rounded-lg bg-card border shadow-soft">
              <ClipboardList className="h-8 w-8 text-primary mb-3 mx-auto" />
              <h3 className="font-semibold mb-2">Voorman App</h3>
              <p className="text-sm text-muted-foreground">
                Snel dagstaten invullen per locatie
              </p>
            </div>
            <div className="p-6 rounded-lg bg-card border shadow-soft">
              <Building2 className="h-8 w-8 text-accent mb-3 mx-auto" />
              <h3 className="font-semibold mb-2">Kantoor Portaal</h3>
              <p className="text-sm text-muted-foreground">
                Beheer tarieven en facturatie
              </p>
            </div>
          </div>

          <Button size="lg" onClick={() => navigate('/auth')} className="shadow-medium">
            Inloggen
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="text-center">
        <p className="text-muted-foreground">Geen rol toegewezen. Neem contact op met de beheerder.</p>
        <Button variant="outline" onClick={() => navigate('/auth')} className="mt-4">
          Uitloggen
        </Button>
      </div>
    </div>
  );
};

export default Index;
