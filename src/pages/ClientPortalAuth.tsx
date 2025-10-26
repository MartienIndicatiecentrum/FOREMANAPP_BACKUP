import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Loader2, ArrowLeft, FileCheck } from 'lucide-react';

const ClientPortalAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Get values directly from form inputs as fallback
      const emailInput = (e.target as HTMLFormElement).querySelector('input[type="email"]') as HTMLInputElement;
      const passwordInput = (e.target as HTMLFormElement).querySelector('input[type="password"]') as HTMLInputElement;
      
      // Normalize user input to avoid invisible/accidental whitespace issues
      const normalizedEmail = (loginEmail || emailInput?.value || '').trim();
      const normalizedPassword = (loginPassword || passwordInput?.value || '').trim();

      const { error } = await signIn(normalizedEmail, normalizedPassword);

      if (!error) {
        navigate('/portal');
      }
    } catch (error: any) {
      console.error('Unexpected error during login:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/portal/login`,
      });

      if (error) {
        toast({
          title: 'Fout bij wachtwoord reset',
          description: error.message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Email verzonden',
          description: 'Controleer je email voor de wachtwoord reset link.',
        });
        setResetEmail('');
      }
    } catch (error: any) {
      console.error('Password reset error:', error);
      toast({
        title: 'Fout',
        description: 'Er ging iets mis bij het verzenden van de reset email.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5 p-4">
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent focus:text-accent-foreground focus:rounded-md focus:shadow-lg"
      >
        Spring naar hoofdinhoud
      </a>

      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="mb-4"
          aria-label="Terug naar hoofdpagina"
        >
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
          Terug
        </Button>

        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent to-accent-hover shadow-medium" aria-hidden="true">
            <FileCheck className="h-8 w-8 text-accent-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
            Klantportaal
          </h1>
        </div>

        <Card className="shadow-strong border-border/50">
          <CardHeader>
            <CardTitle>Welkom bij het Klantportaal</CardTitle>
            <CardDescription>
              Log in om uw opdrachtbonnen te bekijken en goed te keuren
            </CardDescription>
          </CardHeader>
          <CardContent id="main-content">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Inloggen</TabsTrigger>
                <TabsTrigger value="reset">Wachtwoord vergeten</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">E-mailadres</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="naam@bedrijf.nl"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Wachtwoord</Label>
                    <Input
                      id="login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="current-password"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                    aria-label="Inloggen in klantportaal"
                  >
                    {isLoading && (
                      <Loader2
                        className="mr-2 h-4 w-4 animate-spin"
                        aria-label="Bezig met inloggen..."
                        role="status"
                        aria-hidden="true"
                      />
                    )}
                    Inloggen
                  </Button>
                </form>

                <div className="mt-6 p-4 bg-muted rounded-lg">
                  <div className="flex items-start gap-2">
                    <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" aria-hidden="true" />
                    <div className="text-sm text-muted-foreground">
                      <p className="font-medium mb-1">Nog geen account?</p>
                      <p>
                        <button
                          onClick={() => navigate('/portal/register')}
                          className="text-accent hover:underline font-medium"
                        >
                          Registreer hier
                        </button>
                        {' '}of neem contact op met ons kantoor.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="reset">
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reset-email">E-mailadres</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="naam@bedrijf.nl"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="email"
                    />
                    <p className="text-sm text-muted-foreground">
                      Voer je e-mailadres in en we sturen je instructies om je wachtwoord opnieuw in te stellen.
                    </p>
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                    aria-label="Wachtwoord reset aanvragen"
                  >
                    {isLoading && (
                      <Loader2
                        className="mr-2 h-4 w-4 animate-spin"
                        aria-label="Bezig met verwerken..."
                        role="status"
                        aria-hidden="true"
                      />
                    )}
                    Reset link versturen
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Security notice */}
        <div className="mt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Deze portaal is beveiligd en alleen toegankelijk voor geautoriseerde klanten.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClientPortalAuth;
