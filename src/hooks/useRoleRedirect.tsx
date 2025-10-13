import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import type { Enums } from '@/integrations/supabase/types';

type AppRole = Enums<'app_role'>;

/**
 * Hook voor role-based redirects na login
 *
 * Gebruik:
 * ```tsx
 * const { redirectToRole } = useRoleRedirect();
 *
 * // Na succesvolle login:
 * redirectToRole();
 * ```
 */
export function useRoleRedirect() {
  const navigate = useNavigate();
  const { userRole, loading } = useAuth();

  /**
   * Redirect gebruiker naar de juiste pagina op basis van hun rol
   */
  const redirectToRole = () => {
    if (loading || !userRole) return;

    const roleRoutes: Record<AppRole, string> = {
      ADMIN: '/office',
      OFFICE: '/office',
      FOREMAN: '/foreman',
      CLIENT: '/', // CLIENT role not yet implemented
    };

    const route = roleRoutes[userRole as AppRole];
    if (route) {
      navigate(route, { replace: true });
    }
  };

  /**
   * Get the default route for a specific role
   */
  const getDefaultRoute = (role: AppRole): string => {
    const roleRoutes: Record<AppRole, string> = {
      ADMIN: '/office',
      OFFICE: '/office',
      FOREMAN: '/foreman',
      CLIENT: '/',
    };
    return roleRoutes[role] || '/';
  };

  return {
    redirectToRole,
    getDefaultRoute,
    currentRole: userRole,
    isLoading: loading,
  };
}

/**
 * Hook die automatisch redirect bij auth state change
 *
 * Gebruik:
 * ```tsx
 * function LoginPage() {
 *   useAutoRoleRedirect();
 *   // ... rest of component
 * }
 * ```
 */
export function useAutoRoleRedirect(enabled = true) {
  const { userRole, loading, user } = useAuth();
  const { redirectToRole } = useRoleRedirect();

  useEffect(() => {
    if (!enabled || loading || !user) return;

    // Only redirect if we have a valid role
    if (userRole) {
      redirectToRole();
    }
  }, [userRole, loading, user, enabled]);
}

/**
 * Hook die redirect voorkomt als gebruiker al de juiste rol heeft
 *
 * Gebruik:
 * ```tsx
 * function OfficePage() {
 *   const canAccess = useRoleCheck(['OFFICE', 'ADMIN']);
 *
 *   if (!canAccess) {
 *     return <Navigate to="/" />;
 *   }
 *   // ... rest of component
 * }
 * ```
 */
export function useRoleCheck(allowedRoles: AppRole[]): boolean {
  const { userRole, loading } = useAuth();

  if (loading) return false;
  if (!userRole) return false;

  return allowedRoles.includes(userRole as AppRole);
}
