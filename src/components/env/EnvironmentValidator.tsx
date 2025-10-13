import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { validateEnvironment } from '@/lib/api';

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Component die environment variabelen valideert bij opstarten
 */
export function EnvironmentValidator({ children }: { children: React.ReactNode }) {
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const result = validateEnvironment();
    const warnings: string[] = [];

    // Check voor service role key in client (security risk)
    if (import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
      warnings.push('Service role key aanwezig in client (beveiligingsrisico!)');
    }

    // Check voor development mode
    if (import.meta.env.DEV) {
      warnings.push('Draait in development modus');
    }

    setValidation({
      valid: result.valid,
      errors: result.errors,
      warnings,
    });
  }, []);

  // Don't render anything while validating
  if (!validation) {
    return null;
  }

  // If validation failed, show error
  if (!validation.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-destructive/10">
        <Alert variant="destructive" className="max-w-2xl">
          <XCircle className="h-5 w-5" />
          <AlertTitle className="text-lg font-semibold mb-2">
            Configuratiefout
          </AlertTitle>
          <AlertDescription className="space-y-2">
            <p>De applicatie kan niet worden gestart vanwege ontbrekende configuratie:</p>
            <ul className="list-disc list-inside space-y-1 mt-2">
              {validation.errors.map((error, index) => (
                <li key={index} className="text-sm">{error}</li>
              ))}
            </ul>
            <div className="mt-4 p-3 bg-background rounded-md">
              <p className="text-sm font-medium mb-2">Oplossing:</p>
              <ol className="text-sm space-y-1 list-decimal list-inside">
                <li>Controleer of het <code className="px-1 py-0.5 bg-muted rounded">.env</code> bestand bestaat</li>
                <li>Zorg dat alle vereiste variabelen zijn ingesteld</li>
                <li>Herstart de development server</li>
              </ol>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // If we have warnings and not dismissed, show warning
  if (validation.warnings.length > 0 && !dismissed) {
    return (
      <>
        <Alert className="m-4 border-warning bg-warning/10">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <AlertTitle className="text-warning">Waarschuwing</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 mt-2">
              {validation.warnings.map((warning, index) => (
                <li key={index} className="text-sm">{warning}</li>
              ))}
            </ul>
            <button
              onClick={() => setDismissed(true)}
              className="mt-3 text-sm underline hover:no-underline"
            >
              Doorgaan
            </button>
          </AlertDescription>
        </Alert>
        {children}
      </>
    );
  }

  // Everything is valid
  return <>{children}</>;
}

/**
 * Development-only indicator
 */
export function DevelopmentIndicator() {
  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-warning text-warning-foreground rounded-md shadow-lg text-xs font-medium">
        <div className="h-2 w-2 rounded-full bg-warning-foreground animate-pulse" />
        Development Mode
      </div>
    </div>
  );
}

/**
 * Environment info component voor debugging
 */
export function EnvironmentInfo() {
  if (!import.meta.env.DEV) return null;

  const info = {
    'Mode': import.meta.env.MODE,
    'Base URL': import.meta.env.BASE_URL,
    'Supabase URL': import.meta.env.VITE_SUPABASE_URL,
    'Has Anon Key': !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || !!import.meta.env.VITE_SUPABASE_ANON_KEY,
    'Has Service Key': !!import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY,
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      <details className="bg-card border rounded-lg shadow-lg">
        <summary className="px-4 py-2 cursor-pointer font-medium text-sm hover:bg-muted">
          Environment Info
        </summary>
        <div className="px-4 py-3 space-y-2 border-t">
          {Object.entries(info).map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 text-xs">
              <span className="font-medium text-muted-foreground">{key}:</span>
              <span className="font-mono">
                {typeof value === 'boolean' ? (
                  value ? (
                    <CheckCircle2 className="h-3 w-3 text-success inline" />
                  ) : (
                    <XCircle className="h-3 w-3 text-destructive inline" />
                  )
                ) : (
                  value
                )}
              </span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
