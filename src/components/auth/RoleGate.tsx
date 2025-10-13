import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Enums } from '@/integrations/supabase/types';

type AppRole = Enums<'app_role'>;

interface RoleGateProps {
  allow: AppRole[];
  children: ReactNode;
  fallback?: ReactNode;
  redirectTo?: string;
}

/**
 * RoleGate - Route guard component voor role-based access control
 *
 * Gebruik:
 * ```tsx
 * <RoleGate allow={['OFFICE', 'ADMIN']}>
 *   <OfficeDashboard />
 * </RoleGate>
 * ```
 *
 * Props:
 * - allow: Array van toegestane rollen
 * - children: Component(en) om te renderen bij toegang
 * - fallback: Optionele custom 403 UI
 * - redirectTo: Optionele redirect path (anders 403 pagina)
 */
export function RoleGate({ allow, children, fallback, redirectTo }: RoleGateProps) {
  const { user, userRole, loading } = useAuth();

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Toegang controleren...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check role permission
  const hasAccess = userRole && allow.includes(userRole as AppRole);

  if (!hasAccess) {
    // Custom redirect
    if (redirectTo) {
      return <Navigate to={redirectTo} replace />;
    }

    // Custom fallback UI
    if (fallback) {
      return <>{fallback}</>;
    }

    // Default 403 UI
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full border-destructive/50">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="h-6 w-6 text-destructive" />
              <CardTitle className="text-destructive">Geen Toegang</CardTitle>
            </div>
            <CardDescription>
              Je hebt geen toegang tot deze pagina
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4 text-sm">
              <p className="font-medium mb-2">Vereiste rol:</p>
              <div className="flex flex-wrap gap-2">
                {allow.map((role) => (
                  <span
                    key={role}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
            {userRole && (
              <div className="rounded-lg bg-muted p-4 text-sm">
                <p className="font-medium mb-2">Jouw huidige rol:</p>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted-foreground/10">
                  {userRole}
                </span>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => window.history.back()}
              >
                Terug
              </Button>
              <Button
                className="flex-1"
                onClick={() => window.location.href = '/'}
              >
                Naar Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Access granted
  return <>{children}</>;
}

/**
 * withRoleGuard - Higher-Order Component variant van RoleGate
 *
 * Gebruik:
 * ```tsx
 * export default withRoleGuard(OfficeDashboard, ['OFFICE', 'ADMIN']);
 * ```
 */
export function withRoleGuard<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles: AppRole[],
  options?: { redirectTo?: string }
) {
  return function GuardedComponent(props: P) {
    return (
      <RoleGate allow={allowedRoles} redirectTo={options?.redirectTo}>
        <Component {...props} />
      </RoleGate>
    );
  };
}
