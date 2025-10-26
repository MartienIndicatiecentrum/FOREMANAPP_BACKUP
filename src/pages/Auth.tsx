import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { HardHat, Loader2, ClipboardList, Building2, ArrowLeft } from 'lucide-react';
import { PasswordStrengthMeter } from '@/components/ui/password-strength-meter';
import { calculatePasswordStrength } from '@/lib/password-validation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') as 'foreman' | 'office' | null;

  const [isLoading, setIsLoading] = useState(false);
  const [loginTimedOut, setLoginTimedOut] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupFullName, setSignupFullName] = useState('');
  const [signupRole, setSignupRole] = useState<'FOREMAN' | 'OFFICE' | 'CLIENT' | 'ADMIN'>('FOREMAN');
  const [resetEmail, setResetEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Create a timeout promise to prevent infinite loading
    // Using direct API calls should be much faster, so shorter timeout is OK
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Login timeout - verzoek duurde te lang')), 8000);
    });

    try {
      // Get values directly from form inputs as fallback
      const emailInput = (e.target as HTMLFormElement).querySelector('input[type="email"]') as HTMLInputElement;
      const passwordInput = (e.target as HTMLFormElement).querySelector('input[type="password"]') as HTMLInputElement;
      
      // Normalize user input to avoid invisible/accidental whitespace issues
      const normalizedEmail = (loginEmail || emailInput?.value || '').trim();
      const normalizedPassword = (loginPassword || passwordInput?.value || '').trim();

      // Race between login and timeout
      const { error } = await Promise.race([
        signIn(normalizedEmail, normalizedPassword),
        timeoutPromise
      ]) as { error: any };

      if (!error) {
        setLoginTimedOut(false);
        // Redirect based on selected mode, or to home for role detection
        if (mode === 'foreman') {
          navigate('/foreman');
        } else if (mode === 'office') {
          navigate('/office');
        } else {
          navigate('/');
        }
      }
    } catch (error: any) {
      console.error('Unexpected error during login:', error);
      // Show user-friendly error message
      if (error.message?.includes('timeout')) {
        setLoginTimedOut(true);
        // Timeout error - show specific message with troubleshooting steps
        toast({
          title: 'Verbindingsprobleem',
          description: 'De inlogpoging duurt te lang. Mogelijke oorzaken:\n• Langzame internetverbinding\n• Supabase service tijdelijk niet beschikbaar\n• Project gepauzeerd (gratis tier)\n\nProbeer opnieuw of controleer je verbinding.',
          variant: 'destructive',
          duration: 8000,
        });
      } else {
        setLoginTimedOut(false);
        toast({
          title: 'Fout bij inloggen',
          description: error.message || 'Er is een onverwachte fout opgetreden',
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate password strength before submission
    const passwordStrength = calculatePasswordStrength(signupPassword);
    if (!passwordStrength.isValid) {
      return; // Don't submit if password doesn't meet requirements
    }

    setIsLoading(true);

    const { error } = await signUp(signupEmail, signupPassword, signupFullName, signupRole);

    if (!error) {
      // Switch to login tab after successful signup
      setLoginEmail(signupEmail);
    }

    setIsLoading(false);
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsResetting(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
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
      toast({
        title: 'Fout bij wachtwoord reset',
        description: error.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
    } finally {
      setIsResetting(false);
    }
  };

  // Calculate password strength for validation
  const passwordStrength = useMemo(() => calculatePasswordStrength(signupPassword), [signupPassword]);

  const getModeConfig = () => {
    if (mode === 'foreman') {
      return {
        icon: ClipboardList,
        title: 'Voorman App',
        description: 'Log in om dagstaten in te vullen',
        color: 'primary'
      };
    } else if (mode === 'office') {
      return {
        icon: Building2,
        title: 'Kantoor Portaal',
        description: 'Log in om tarieven en facturatie te beheren',
        color: 'accent'
      };
    }
    return {
      icon: HardHat,
      title: 'BouwApp',
      description: 'Log in of maak een account aan',
      color: 'primary'
    };
  };

  const config = getModeConfig();
  const ModeIcon = config.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg"
      >
        Spring naar hoofdinhoud
      </a>

      <div className="w-full max-w-md">
        {mode && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="mb-4"
            aria-label="Terug naar rolselectie"
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Terug
          </Button>
        )}

        <div className="flex items-center justify-center mb-8 gap-3">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${mode === 'office' ? 'from-accent to-accent-hover' : 'from-primary to-primary-hover'} shadow-medium`} aria-hidden="true">
            <ModeIcon className="h-8 w-8 text-primary-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {config.title}
          </h1>
        </div>

        <Card className="shadow-strong border-border/50">
          <CardHeader>
            <CardTitle>Welkom</CardTitle>
            <CardDescription>{config.description}</CardDescription>
          </CardHeader>
          <CardContent id="main-content">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Inloggen</TabsTrigger>
                <TabsTrigger value="signup">Registreren</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">E-mailadres</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="naam@voorbeeld.nl"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      disabled={isLoading}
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
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading} aria-label="Inloggen met e-mail en wachtwoord">
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-label="Bezig met inloggen..." role="status" aria-hidden="true" />}
                    Inloggen
                  </Button>

                  {loginTimedOut && (
                    <div className="mt-2 rounded border border-destructive/30 bg-destructive/5 p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-destructive">Verbindingsprobleem: timeout</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            setLoginTimedOut(false);
                            handleLogin(e as unknown as React.FormEvent);
                          }}
                          disabled={isLoading}
                        >
                          Probeer opnieuw
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Password Reset Link */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="link" className="w-full text-sm text-muted-foreground" type="button">
                        Wachtwoord vergeten?
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Wachtwoord resetten</DialogTitle>
                        <DialogDescription>
                          Voer je e-mailadres in en we sturen je een link om je wachtwoord opnieuw in te stellen.
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handlePasswordReset} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="reset-email">E-mailadres</Label>
                          <Input
                            id="reset-email"
                            type="email"
                            placeholder="naam@voorbeeld.nl"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            required
                            disabled={isResetting}
                          />
                        </div>
                        <Button type="submit" className="w-full" disabled={isResetting}>
                          {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Verstuur reset link
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Volledige naam</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="Jan Jansen"
                      value={signupFullName}
                      onChange={(e) => setSignupFullName(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">E-mailadres</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="naam@voorbeeld.nl"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Wachtwoord</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={12}
                      aria-describedby="password-requirements"
                    />
                    <div id="password-requirements" className="mt-2">
                      <PasswordStrengthMeter password={signupPassword} showFeedback={true} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-role">Rol</Label>
                    <Select value={signupRole} onValueChange={(value) => setSignupRole(value as 'FOREMAN' | 'OFFICE' | 'CLIENT' | 'ADMIN')} disabled={isLoading}>
                      <SelectTrigger id="signup-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FOREMAN">Voorman - Alleen tot Voorman pagina</SelectItem>
                        <SelectItem value="OFFICE">Kantoor - Alleen tot Kantoor pagina</SelectItem>
                        <SelectItem value="CLIENT">Klant - Alleen tot Klantportaal pagina</SelectItem>
                        <SelectItem value="ADMIN">Admin - Toegang tot alle pagina's</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || !passwordStrength.isValid}
                    aria-label="Nieuw account aanmaken"
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-label="Bezig met account aanmaken..." role="status" aria-hidden="true" />}
                    Account aanmaken
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
