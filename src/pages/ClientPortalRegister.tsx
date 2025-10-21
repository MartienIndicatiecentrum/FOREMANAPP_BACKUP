import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientPortalAuth } from '@/hooks/useClientPortalAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, FileCheck, CheckCircle2 } from 'lucide-react';
import { PasswordStrengthMeter } from '@/components/ui/password-strength-meter';
import { validatePassword } from '@/lib/password-validation';

const ClientPortalRegister = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');

  // Validation errors
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [fullNameError, setFullNameError] = useState('');

  const { signUp } = useClientPortalAuth();
  const navigate = useNavigate();

  const validateForm = (): boolean => {
    let isValid = true;

    // Reset errors
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setFullNameError('');

    // Validate email
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!email) {
      setEmailError('E-mailadres is verplicht');
      isValid = false;
    } else if (!emailRegex.test(email)) {
      setEmailError('Ongeldig e-mailadres');
      isValid = false;
    }

    // Validate full name
    if (!fullName || fullName.trim().length < 2) {
      setFullNameError('Volledige naam is verplicht (minimaal 2 karakters)');
      isValid = false;
    }

    // Validate password
    const passwordErrors = validatePassword(password);
    console.log('Password validation result:', passwordErrors);
    if (passwordErrors && passwordErrors.length > 0) {
      setPasswordError(passwordErrors[0] || 'Wachtwoord voldoet niet aan de eisen');
      isValid = false;
    }

    // Validate password confirmation
    if (password !== confirmPassword) {
      setConfirmPasswordError('Wachtwoorden komen niet overeen');
      isValid = false;
    }

    return isValid;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Get values directly from form inputs as fallback
    const fullNameInput = (e.target as HTMLFormElement).querySelector('#fullName') as HTMLInputElement;
    const emailInput = (e.target as HTMLFormElement).querySelector('#email') as HTMLInputElement;
    const phoneInput = (e.target as HTMLFormElement).querySelector('#phone') as HTMLInputElement;
    const jobTitleInput = (e.target as HTMLFormElement).querySelector('#jobTitle') as HTMLInputElement;
    const passwordInput = (e.target as HTMLFormElement).querySelector('#password') as HTMLInputElement;
    const confirmPasswordInput = (e.target as HTMLFormElement).querySelector('#confirmPassword') as HTMLInputElement;

    // Use form values as fallback if state is empty
    const actualFullName = fullName || fullNameInput?.value || '';
    const actualEmail = email || emailInput?.value || '';
    const actualPhone = phone || phoneInput?.value || '';
    const actualJobTitle = jobTitle || jobTitleInput?.value || '';
    const actualPassword = password || passwordInput?.value || '';
    const actualConfirmPassword = confirmPassword || confirmPasswordInput?.value || '';

    // Validate with actual values
    let isValid = true;

    // Reset errors
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setFullNameError('');

    // Validate email
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!actualEmail) {
      setEmailError('E-mailadres is verplicht');
      isValid = false;
    } else if (!emailRegex.test(actualEmail)) {
      setEmailError('Ongeldig e-mailadres');
      isValid = false;
    }

    // Validate full name
    if (!actualFullName || actualFullName.trim().length < 2) {
      setFullNameError('Volledige naam is verplicht (minimaal 2 karakters)');
      isValid = false;
    }

    // Validate password
    const passwordErrors = validatePassword(actualPassword);
    console.log('Password validation result:', passwordErrors);
    if (passwordErrors && passwordErrors.length > 0) {
      setPasswordError(passwordErrors[0] || 'Wachtwoord voldoet niet aan de eisen');
      isValid = false;
    }

    // Validate password confirmation
    if (actualPassword !== actualConfirmPassword) {
      setConfirmPasswordError('Wachtwoorden komen niet overeen');
      isValid = false;
    }

    if (!isValid) {
      return;
    }

    setIsLoading(true);

    const { error } = await signUp(
      actualEmail,
      actualPassword,
      actualFullName,
      actualPhone || undefined,
      actualJobTitle || undefined
    );

    if (!error) {
      setRegistrationComplete(true);
    }

    setIsLoading(false);
  };

  if (registrationComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5 p-4">
        <Card className="w-full max-w-md shadow-strong border-border/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 rounded-full bg-green-100 w-fit">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Registratie Succesvol!</CardTitle>
            <CardDescription>
              Je account is aangemaakt
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
              <h3 className="font-medium mb-2">Volgende stappen:</h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Controleer je e-mail ({email}) voor de verificatielink</li>
                <li>Klik op de verificatielink om je e-mailadres te bevestigen</li>
                <li>Neem contact op met ons kantoor om toegang te krijgen tot een bedrijf</li>
                <li>Na goedkeuring kun je inloggen in het klantportaal</li>
              </ol>
            </div>

            <Button
              onClick={() => navigate('/portal/login')}
              className="w-full"
            >
              Ga naar inlogpagina
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
          onClick={() => navigate('/portal/login')}
          className="mb-4"
          aria-label="Terug naar inlogpagina"
        >
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
          Terug naar inloggen
        </Button>

        <div className="flex items-center justify-center mb-8 gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent to-accent-hover shadow-medium" aria-hidden="true">
            <FileCheck className="h-8 w-8 text-accent-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
            Registreren
          </h1>
        </div>

        <Card className="shadow-strong border-border/50">
          <CardHeader>
            <CardTitle>Account aanmaken</CardTitle>
            <CardDescription>
              Maak een account aan voor toegang tot het klantportaal
            </CardDescription>
          </CardHeader>
          <CardContent id="main-content">
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Full Name */}
              <div className="space-y-2">
                <Label htmlFor="fullName">
                  Volledige naam <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Jan Jansen"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFullNameError('');
                  }}
                  required
                  disabled={isLoading}
                  autoComplete="name"
                  aria-invalid={!!fullNameError}
                  aria-describedby={fullNameError ? "fullName-error" : undefined}
                />
                {fullNameError && (
                  <p id="fullName-error" className="text-sm text-destructive">
                    {fullNameError}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  E-mailadres <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="naam@bedrijf.nl"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  required
                  disabled={isLoading}
                  autoComplete="email"
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? "email-error" : undefined}
                />
                {emailError && (
                  <p id="email-error" className="text-sm text-destructive">
                    {emailError}
                  </p>
                )}
              </div>

              {/* Phone (optional) */}
              <div className="space-y-2">
                <Label htmlFor="phone">Telefoonnummer</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+31612345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={isLoading}
                  autoComplete="tel"
                />
              </div>

              {/* Job Title (optional) */}
              <div className="space-y-2">
                <Label htmlFor="jobTitle">Functietitel</Label>
                <Input
                  id="jobTitle"
                  type="text"
                  placeholder="Projectmanager"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  disabled={isLoading}
                  autoComplete="organization-title"
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password">
                  Wachtwoord <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  required
                  disabled={isLoading}
                  autoComplete="new-password"
                  aria-invalid={!!passwordError}
                  aria-describedby={passwordError ? "password-error" : "password-strength"}
                />
                <PasswordStrengthMeter password={password} id="password-strength" />
                {passwordError && (
                  <p id="password-error" className="text-sm text-destructive">
                    {passwordError}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">
                  Bevestig wachtwoord <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setConfirmPasswordError('');
                  }}
                  required
                  disabled={isLoading}
                  autoComplete="new-password"
                  aria-invalid={!!confirmPasswordError}
                  aria-describedby={confirmPasswordError ? "confirmPassword-error" : undefined}
                />
                {confirmPasswordError && (
                  <p id="confirmPassword-error" className="text-sm text-destructive">
                    {confirmPasswordError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-label="Registreren"
              >
                {isLoading && (
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-label="Bezig met registreren..."
                    role="status"
                    aria-hidden="true"
                  />
                )}
                Account aanmaken
              </Button>
            </form>

            <div className="mt-6 p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Let op:</span> Na registratie moet je account nog goedgekeurd worden door ons kantoor voordat je toegang krijgt tot het klantportaal.
              </p>
            </div>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              Heb je al een account?{' '}
              <button
                onClick={() => navigate('/portal/login')}
                className="text-accent hover:underline font-medium"
              >
                Log hier in
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Security notice */}
        <div className="mt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Jouw gegevens worden veilig opgeslagen en alleen gebruikt voor toegang tot het klantportaal.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClientPortalRegister;
