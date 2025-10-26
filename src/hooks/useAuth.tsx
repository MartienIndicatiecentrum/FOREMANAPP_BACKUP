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

interface ClientAccess {
  client_id: string;
  client_name: string;
  can_approve: boolean;
  can_reject: boolean;
  can_view_history: boolean;
}

interface Portal {
  portal: string;
  display_name: string;
  route: string;
  icon: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  userRole: string | null;
  userRoles: string[];
  clientAccess: ClientAccess[];
  availablePortals: Portal[];
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string, role?: 'FOREMAN' | 'OFFICE' | 'CLIENT' | 'ADMIN') => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  emergencyLogout: () => void;
  hasClientAccess: (clientId: string) => boolean;
  getLastVisitedPortal: () => string | null;
  setLastVisitedPortal: (route: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [clientAccess, setClientAccess] = useState<ClientAccess[]>([]);
  const [availablePortals, setAvailablePortals] = useState<Portal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [timeoutCountdown, setTimeoutCountdown] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    let initialSessionProcessed = false;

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
        if (!mounted) return;

        console.log('🔐 Auth state changed:', event, 'Session exists:', !!session);

        // Skip INITIAL_SESSION event - this is fired on mount and getSession() handles it
        if (event === 'INITIAL_SESSION') {
          console.log('🔐 Skipping INITIAL_SESSION - handled by getSession()');
          return;
        }

        // For SIGNED_IN events, skip if this is from getSession (already processed)
        // but allow actual login events (user just signed in)
        if (event === 'SIGNED_IN' && initialSessionProcessed && session?.user) {
          // Check if this is a duplicate of an already-loaded session
          // by comparing timestamps or checking if we already have user data
          if (userRole !== null && user?.id === session.user.id) {
            console.log('🔐 Skipping duplicate SIGNED_IN - user data already loaded');
            return;
          }
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          console.log('🔐 Fetching user data for:', session.user.email);
          // Fetch user data immediately without setTimeout
          await fetchUserRole(session.user.id);
          await fetchClientAccess(session.user.id);
          await fetchAvailablePortals(session.user.id);

          // Start session monitoring for logged-in users
          startSessionMonitoring();
          console.log('🔐 User data loaded successfully');
        } else {
          setUserRole(null);
          setUserRoles([]);
          setClientAccess([]);
          setAvailablePortals([]);
          // Stop session monitoring when logged out
          stopSessionMonitoring();
        }
      }
    );

    // Check for existing session (only runs once on mount)
    // Add timeout to prevent infinite loading
    const sessionTimeout = setTimeout(() => {
      if (!mounted) return;
      console.warn('⚠️ Session check timed out after 15s, setting loading to false');
      setLoading(false);
      initialSessionProcessed = true;
    }, 15000); // 15 second timeout - increased for cloud API latency

    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!mounted) return;
        clearTimeout(sessionTimeout);
        initialSessionProcessed = true;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          console.log('🔐 Existing session found for:', session.user.email);
          await fetchUserRole(session.user.id);
          await fetchClientAccess(session.user.id);
          await fetchAvailablePortals(session.user.id);
          startSessionMonitoring();
        }
        setLoading(false);
      })
      .catch(async (error) => {
        if (!mounted) return;
        clearTimeout(sessionTimeout);
        console.error('❌ Error getting session:', error);

        // Fallback: Try to recover session from localStorage
        console.log('🔄 Attempting localStorage session fallback...');
        try {
          const storedSession = localStorage.getItem('sb-hongpvcebredljrxtjsi-auth-token');
          if (storedSession) {
            const parsed = JSON.parse(storedSession);

            // Check if we have a valid session with access_token and user
            if (parsed.access_token && parsed.user) {
              console.log('✅ Found stored session for:', parsed.user.email);
              setSession(parsed);
              setUser(parsed.user);

              // Fetch user data with the recovered session
              await fetchUserRole(parsed.user.id);
              await fetchClientAccess(parsed.user.id);
              await fetchAvailablePortals(parsed.user.id);
              startSessionMonitoring();

              toast({
                title: 'Sessie hersteld',
                description: 'Je sessie is succesvol hersteld van lokale opslag',
              });
            } else {
              console.warn('⚠️ Stored session invalid or expired');
            }
          } else {
            console.log('ℹ️ No stored session found in localStorage');
          }
        } catch (fallbackError) {
          console.error('❌ localStorage fallback failed:', fallbackError);
        }

        setLoading(false);
        initialSessionProcessed = true;
      });

    return () => {
      mounted = false;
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
      // Fetch all roles for this user
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (error) throw error;

      // Handle multiple roles - prioritize ADMIN > OFFICE > FOREMAN > CLIENT
      if (data && data.length > 0) {
        const roles = data.map(r => r.role);
        setUserRoles(roles);

        // Set primary role based on priority
        if (roles.includes('ADMIN')) {
          setUserRole('ADMIN');
        } else if (roles.includes('OFFICE')) {
          setUserRole('OFFICE');
        } else if (roles.includes('FOREMAN')) {
          setUserRole('FOREMAN');
        } else if (roles.includes('CLIENT')) {
          setUserRole('CLIENT');
        } else {
          setUserRole(null);
        }
      } else {
        setUserRole(null);
        setUserRoles([]);
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole(null);
      setUserRoles([]);
    }
  };

  const fetchClientAccess = async (userId: string) => {
    try {
      console.log('[useAuth] fetchClientAccess called for user:', userId);
      // Fetch client access for this user
      const { data, error } = await supabase
        .from('user_client_access')
        .select(`
          client_id,
          can_approve,
          can_reject,
          can_view_history,
          client:clients(name)
        `)
        .eq('user_id', userId);

      if (error) {
        console.error('[useAuth] Error fetching client access:', error);
        throw error;
      }

      console.log('[useAuth] Raw client access data:', data);

      if (data) {
        const access = data.map((item: any) => ({
          client_id: item.client_id,
          client_name: item.client?.name || 'Onbekend',
          can_approve: item.can_approve,
          can_reject: item.can_reject,
          can_view_history: item.can_view_history,
        }));
        console.log('[useAuth] Processed client access:', access);
        setClientAccess(access);
      } else {
        console.log('[useAuth] No client access data found');
        setClientAccess([]);
      }
    } catch (error) {
      console.error('Error fetching client access:', error);
      setClientAccess([]);
    }
  };

  const fetchAvailablePortals = async (userId: string) => {
    try {
      // Call the database function to get available portals
      const { data, error } = await supabase
        .rpc('get_user_portals', { p_user_id: userId });

      if (error) throw error;

      if (data) {
        setAvailablePortals(data);
      } else {
        setAvailablePortals([]);
      }
    } catch (error) {
      console.error('Error fetching available portals:', error);
      setAvailablePortals([]);
    }
  };

  const hasClientAccess = (clientId: string): boolean => {
    return clientAccess.some(access => access.client_id === clientId);
  };

  const getLastVisitedPortal = (): string | null => {
    return localStorage.getItem('lastVisitedPortal');
  };

  const setLastVisitedPortal = (route: string) => {
    localStorage.setItem('lastVisitedPortal', route);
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

      console.log('🔐 Attempting sign in with direct API (faster)...');
      const startTime = Date.now();

      // Use direct API call instead of Supabase client to avoid timeout issues
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
      const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('Missing Supabase environment variables');
      }

      const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const duration = Date.now() - startTime;
      console.log(`🔐 Direct API sign in completed in ${duration}ms`);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('🔐 Direct API sign in error:', errorData, `(after ${duration}ms)`);
        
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
            description: errorData.error_description || errorData.message || 'Onbekende fout' + (attemptsMessage ? ` ${attemptsMessage}` : ''),
            variant: 'destructive',
          });
        }

        return { error: errorData };
      }

      const authData = await response.json();
      
      // Store the session data in localStorage for Supabase client to pick up
      localStorage.setItem('sb-' + SUPABASE_URL.split('//')[1].split('.')[0] + '-auth-token', JSON.stringify({
        access_token: authData.access_token,
        refresh_token: authData.refresh_token,
        expires_at: authData.expires_at,
        expires_in: authData.expires_in,
        token_type: authData.token_type,
        user: authData.user
      }));

      // Trigger auth state change manually since we bypassed the client
      window.dispatchEvent(new CustomEvent('supabase:auth:change', {
        detail: { event: 'SIGNED_IN', session: { user: authData.user, access_token: authData.access_token } }
      }));

      console.log('🔐 Direct API sign in successful:', authData.user.email);
      
      // Successful login - reset rate limit
      recordSuccessfulLogin();

      return { error: null };
    } catch (error: any) {
      console.error('🔐 Sign in error:', error);
      
      // Record failed attempt for network/unexpected errors
      recordFailedAttempt();

      toast({
        title: 'Login mislukt',
        description: error.message || 'Netwerkfout opgetreden',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, role: 'FOREMAN' | 'OFFICE' | 'CLIENT' | 'ADMIN' = 'FOREMAN') => {
    try {
      const redirectUrl = `${window.location.origin}/`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            name: fullName,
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
        // Create profile and role (client-side approach since trigger can't be enabled)
        try {
          console.log('Creating profile for user:', data.user.id);

          // Upsert profile (prevents duplicate key errors)
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
              id: data.user.id,
              email: data.user.email,
              full_name: fullName,  // Fixed: changed 'name' to 'full_name'
            }, {
              onConflict: 'id'
            });

          if (profileError) {
            console.error('Error creating profile:', profileError);
            throw new Error(`Database error: ${profileError.message}`);
          }

          console.log('Creating user role for user:', data.user.id, 'with role:', role);

          // Upsert the selected role (prevents duplicate key errors)
          const { error: roleError } = await supabase
            .from('user_roles')
            .upsert({
              user_id: data.user.id,
              role: role
            }, {
              onConflict: 'user_id,role'
            });

          if (roleError) {
            console.error('Error creating user role:', roleError);
            throw new Error(`Database error: ${roleError.message}`);
          }

          console.log('Profile and role created successfully');

          toast({
            title: 'Account aangemaakt',
            description: 'Je kunt nu inloggen met je gegevens.',
          });
        } catch (setupError: any) {
          console.error('Error setting up user profile:', setupError);
          toast({
            title: 'Registratie mislukt',
            description: setupError.message || 'Er is een fout opgetreden bij het aanmaken van je profiel',
            variant: 'destructive',
          });
          return { error: setupError };
        }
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
      console.log('🔓 Starting sign out process...');
      console.log('🔓 Current user:', user?.email);
      console.log('🔓 Current session:', !!session);

      // Stop session monitoring first
      stopSessionMonitoring();
      console.log('🔓 Session monitoring stopped');

      // Try Supabase logout if available
      if (supabase) {
        try {
          console.log('🔓 Calling supabase.auth.signOut()...');
          const { error } = await supabase.auth.signOut();
          if (error) {
            console.error('🔓 Supabase signOut error:', error);
            // Don't throw - continue with local cleanup
          } else {
            console.log('🔓 Supabase auth cleared');
          }
        } catch (supabaseError) {
          console.error('🔓 Supabase signOut failed:', supabaseError);
          // Continue with local cleanup
        }
      } else {
        console.warn('🔓 Supabase client not available - doing local cleanup only');
      }

      // Always do local cleanup
      localStorage.clear(); // Clear all localStorage data
      console.log('🔓 localStorage cleared');

      setUser(null);
      setSession(null);
      setUserRole(null);
      setUserRoles([]);
      setClientAccess([]);
      setAvailablePortals([]);
      console.log('🔓 State cleared');

      toast({
        title: 'Uitgelogd',
        description: 'Je bent succesvol uitgelogd.',
      });

      console.log('🔓 Redirecting to home page...');
      // Force reload to clear all state
      setTimeout(() => {
        window.location.href = '/auth';
      }, 300);
    } catch (error: any) {
      console.error('🔓 Sign out error:', error);
      
      // Force logout even if there's an error
      localStorage.clear();
      setUser(null);
      setSession(null);
      setUserRole(null);
      setUserRoles([]);
      setClientAccess([]);
      setAvailablePortals([]);
      
      toast({
        title: 'Uitgelogd',
        description: 'Je bent uitgelogd (met fout).',
      });

      setTimeout(() => {
        window.location.href = '/auth';
      }, 500);
    }
  };

  // Emergency logout function that works without Supabase
  const emergencyLogout = () => {
    console.log('🚨 Emergency logout triggered');
    localStorage.clear();
    setUser(null);
    setSession(null);
    setUserRole(null);
    setUserRoles([]);
    setClientAccess([]);
    setAvailablePortals([]);
    stopSessionMonitoring();
    window.location.href = '/auth';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        userRole,
        userRoles,
        clientAccess,
        availablePortals,
        loading,
        signIn,
        signUp,
        signOut,
        emergencyLogout,
        hasClientAccess,
        getLastVisitedPortal,
        setLastVisitedPortal,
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
