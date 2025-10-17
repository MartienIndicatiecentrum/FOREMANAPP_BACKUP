import { useState, useEffect, createContext, useContext } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  isLockedOut,
  recordFailedAttempt,
  recordSuccessfulLogin,
  formatLockoutTime,
} from '@/lib/rate-limiter';
import { getSessionMonitor, destroySessionMonitor } from '@/lib/session-monitor';
import { SessionTimeoutDialog } from '@/components/ui/session-timeout-dialog';
import { safeTestModeCheck, TEST_USERS } from '@/lib/test-mode';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  userRole: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [timeoutCountdown, setTimeoutCountdown] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    let isInitialLoad = true;

    // TEST MODE: Bypass authentication for testing
    if (safeTestModeCheck()) {
      console.warn('🧪 TEST MODE: Auth bypass active - gebruik echte authenticatie');

      toast({
        title: '🧪 Test Mode Actief',
        description: 'Log in met een echte test account om te beginnen',
        duration: 5000,
      });

      setLoading(false);
      // Continue with normal auth flow - test mode needs a real account
    }

    // NORMAL MODE: Regular authentication flow
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // Skip the initial SIGNED_IN event to avoid duplicate calls
        if (isInitialLoad && event === 'SIGNED_IN') {
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Fetch user role immediately without setTimeout
          await fetchUserRole(session.user.id);

          // Start session monitoring for logged-in users
          startSessionMonitoring();
        } else {
          setUserRole(null);
          // Stop session monitoring when logged out
          stopSessionMonitoring();
        }
      }
    );

    // Check for existing session (only runs once on mount)
    // Add timeout to prevent infinite loading
    const sessionTimeout = setTimeout(() => {
      console.warn('Session check timed out, setting loading to false');
      setLoading(false);
      isInitialLoad = false;
    }, 5000); // 5 second timeout

    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        clearTimeout(sessionTimeout);
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchUserRole(session.user.id);
          startSessionMonitoring();
        }
        setLoading(false);
        isInitialLoad = false;
      })
      .catch((error) => {
        clearTimeout(sessionTimeout);
        console.error('Error getting session:', error);
        setLoading(false);
        isInitialLoad = false;
      });

    return () => {
      subscription.unsubscribe();
      stopSessionMonitoring();
    };
  }, []);

  const startSessionMonitoring = () => {
    const monitor = getSessionMonitor({
      idleTimeout: 30 * 60 * 1000, // 30 minutes idle
      warningTime: 5 * 60 * 1000, // 5 minute warning
      checkInterval: 60 * 1000, // Check every minute
    });

    // Handle idle timeout - automatically logout
    monitor.onIdle(() => {
      toast({
        title: 'Sessie verlopen',
        description: 'Je bent automatisch uitgelogd vanwege inactiviteit.',
        variant: 'destructive',
      });
      signOut();
    });

    // Handle warning - show dialog
    monitor.onWarning((timeRemaining) => {
      setTimeoutCountdown(timeRemaining);
      setShowTimeoutWarning(true);
    });

    // Handle activity - hide warning
    monitor.onActivity(() => {
      setShowTimeoutWarning(false);
    });

    monitor.start();
  };

  const stopSessionMonitoring = () => {
    destroySessionMonitor();
    setShowTimeoutWarning(false);
  };

  const handleContinueSession = () => {
    setShowTimeoutWarning(false);
    const monitor = getSessionMonitor();
    monitor.resetActivity();
  };

  const fetchUserRole = async (userId: string) => {
    try {
      // Optimized query: only fetch first matching role, ordered by priority
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .order('role', { ascending: true }) // ADMIN < FOREMAN < OFFICE alphabetically
        .limit(3); // Maximum 3 roles per user

      if (error) throw error;

      // Handle multiple roles - prioritize ADMIN > OFFICE > FOREMAN
      if (data && data.length > 0) {
        const roles = data.map(r => r.role);
        if (roles.includes('ADMIN')) {
          setUserRole('ADMIN');
        } else if (roles.includes('OFFICE')) {
          setUserRole('OFFICE');
        } else if (roles.includes('FOREMAN')) {
          setUserRole('FOREMAN');
        } else {
          setUserRole(null);
        }
      } else {
        setUserRole(null);
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole(null);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Check if user is locked out due to too many failed attempts
      const lockoutStatus = isLockedOut();
      if (lockoutStatus.locked && lockoutStatus.remainingTime) {
        const lockoutError = {
          message: `Te veel mislukte inlogpogingen. Probeer het over ${formatLockoutTime(lockoutStatus.remainingTime)} opnieuw.`,
          status: 429, // Too Many Requests
        };

        toast({
          title: 'Account tijdelijk vergrendeld',
          description: lockoutError.message,
          variant: 'destructive',
        });

        return { error: lockoutError };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Record failed attempt and check if lockout should be triggered
        const rateLimitResult = recordFailedAttempt();

        if (rateLimitResult.shouldLockout) {
          toast({
            title: 'Account vergrendeld',
            description: `Te veel mislukte inlogpogingen. Je account is voor 15 minuten vergrendeld.`,
            variant: 'destructive',
          });
        } else {
          const attemptsMessage = rateLimitResult.attemptsRemaining === 1
            ? `Je hebt nog ${rateLimitResult.attemptsRemaining} poging over voordat je account wordt vergrendeld.`
            : rateLimitResult.attemptsRemaining > 0
            ? `Je hebt nog ${rateLimitResult.attemptsRemaining} pogingen over voordat je account wordt vergrendeld.`
            : '';

          toast({
            title: 'Login mislukt',
            description: error.message + (attemptsMessage ? ` ${attemptsMessage}` : ''),
            variant: 'destructive',
          });
        }
      } else {
        // Successful login - reset rate limit
        recordSuccessfulLogin();
      }

      return { error };
    } catch (error: any) {
      // Record failed attempt for network/unexpected errors
      recordFailedAttempt();

      toast({
        title: 'Login mislukt',
        description: error.message,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        toast({
          title: 'Registratie mislukt',
          description: error.message,
          variant: 'destructive',
        });
      } else if (data.user) {
        // Fallback: Create default role if trigger doesn't work
        try {
          await supabase
            .from('user_roles')
            .insert({
              user_id: data.user.id,
              role: 'FOREMAN'
            });
        } catch (roleError) {
          // Role assignment handled by trigger or already exists
        }

        toast({
          title: 'Account aangemaakt',
          description: 'Je kunt nu inloggen met je gegevens.',
        });
      }

      return { error };
    } catch (error: any) {
      toast({
        title: 'Registratie mislukt',
        description: error.message || 'Er is een fout opgetreden',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signOut = async () => {
    try {
      // Stop session monitoring
      stopSessionMonitoring();

      // Clear all client-side data
      await supabase.auth.signOut();
      localStorage.clear(); // Clear all localStorage data
      setUser(null);
      setSession(null);
      setUserRole(null);

      toast({
        title: 'Uitgelogd',
        description: 'Je bent succesvol uitgelogd.',
      });

      // Redirect to the main landing page after logout
      window.location.href = '/';
    } catch (error: any) {
      toast({
        title: 'Fout bij uitloggen',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        userRole,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
      <SessionTimeoutDialog
        open={showTimeoutWarning}
        timeRemaining={timeoutCountdown}
        onContinue={handleContinueSession}
        onLogout={signOut}
      />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
