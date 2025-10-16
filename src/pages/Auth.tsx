import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HardHat, Loader2, ClipboardList, Building2, ArrowLeft } from 'lucide-react';
import { PasswordStrengthMeter } from '@/components/ui/password-strength-meter';
import { calculatePasswordStrength } from '@/lib/password-validation';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') as 'foreman' | 'office' | null;

  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupFullName, setSignupFullName] = useState('');

  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const { error } = await signIn(loginEmail, loginPassword);

    if (!error) {
      // Redirect based on selected mode, or to home for role detection
      if (mode === 'foreman') {
        navigate('/foreman');
      } else if (mode === 'office') {
        navigate('/office');
      } else {
        navigate('/');
      }
    }

    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate password strength before submission
    const passwordStrength = calculatePasswordStrength(signupPassword);
    if (!passwordStrength.isValid) {
      return; // Don't submit if password doesn't meet requirements
    }

    setIsLoading(true);

    const { error } = await signUp(signupEmail, signupPassword, signupFullName);

    if (!error) {
      // Switch to login tab after successful signup
      setLoginEmail(signupEmail);
    }

    setIsLoading(false);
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
