import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Plan } from '@/types';
import type { AccountProfile, BillingConfig } from '@/types/account';
import { authConfigured, getAuthRedirectUrl, getSupabase } from '@/lib/supabase';
import { getEffectivePlan } from '@/services/account/plan';
import { fetchBillingConfig as requestBillingConfig } from '@/services/billing/api';

export interface AuthContextValue {
  /** True when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY were set at build time. */
  configured: boolean;
  /** True while the persisted session is being restored. */
  loading: boolean;
  session: Session | null;
  user: User | null;
  email: string | null;
  profile: AccountProfile | null;
  profileLoading: boolean;
  /** Effective plan resolved from the server profile and its expiry. */
  planId: Plan;
  isPro: boolean;
  planExpiresAt: string | null;
  billingConfig: BillingConfig | null;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithEmail: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshBillingConfig: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface RawProfileRow {
  id: string;
  email: string | null;
  plan: string;
  plan_expires_at: string | null;
  plan_source: string | null;
}

function mapProfileRow(row: RawProfileRow): AccountProfile {
  return {
    id: row.id,
    email: row.email,
    plan: row.plan === 'pro' ? 'pro' : 'free',
    planExpiresAt: row.plan_expires_at,
    planSource: row.plan_source,
  };
}

function freeProfileFor(user: User): AccountProfile {
  return {
    id: user.id,
    email: user.email ?? null,
    plan: 'free',
    planExpiresAt: null,
    planSource: null,
  };
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}

/**
 * Optional Supabase account state. Without Supabase env variables the app is a
 * pure local static site: no network requests, no accounts, and everyone is Free.
 * The plan is read from `public.profiles` (RLS: own row only) and only the
 * service-role Edge Functions can change it after a verified payment.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(authConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [billingConfig, setBillingConfig] = useState<BillingConfig | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (authUser: User) => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, plan, plan_expires_at, plan_source')
      .eq('id', authUser.id)
      .maybeSingle();

    if (currentUserIdRef.current !== authUser.id) return;

    if (error || !data) {
      setProfile((previous) =>
        previous && previous.id === authUser.id ? previous : freeProfileFor(authUser),
      );
      setProfileLoading(false);
      return;
    }

    setProfile(mapProfileRow(data as RawProfileRow));
    setProfileLoading(false);
  }, []);

  const loadBillingConfig = useCallback(async (userId: string) => {
    const config = await requestBillingConfig();
    if (currentUserIdRef.current !== userId) return;
    setBillingConfig(config);
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const restored = data.session;
        const restoredUser = restored?.user ?? null;
        currentUserIdRef.current = restoredUser?.id ?? null;
        setSession(restored);
        setUser(restoredUser);
        setLoading(false);
        if (restoredUser) {
          setProfileLoading(true);
          void loadProfile(restoredUser);
          void loadBillingConfig(restoredUser.id);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      const nextUser = nextSession?.user ?? null;
      const changedUser = currentUserIdRef.current !== (nextUser?.id ?? null);
      currentUserIdRef.current = nextUser?.id ?? null;
      setSession(nextSession);
      setUser(nextUser);
      setLoading(false);

      if (!nextUser) {
        setProfile(null);
        setBillingConfig(null);
        setProfileLoading(false);
        return;
      }

      if (changedUser) {
        setProfile(null);
        setBillingConfig(null);
        setProfileLoading(true);
      }
      // Defer Supabase calls outside the auth callback to avoid deadlocks.
      window.setTimeout(() => {
        if (!active || currentUserIdRef.current !== nextUser.id) return;
        void loadProfile(nextUser);
        if (changedUser) void loadBillingConfig(nextUser.id);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile, loadBillingConfig]);

  // Refresh the profile and billing options when the tab regains focus, so an
  // approved payment or an expired plan is picked up without a hard reload.
  useEffect(() => {
    if (!user) return;
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadProfile(user);
        void loadBillingConfig(user.id);
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [user, loadProfile, loadBillingConfig]);

  // Refresh exactly when a Pro entitlement expires while the app stays open.
  useEffect(() => {
    if (!profile || profile.plan !== 'pro' || !profile.planExpiresAt) return;
    const expiresAt = Date.parse(profile.planExpiresAt);
    if (!Number.isFinite(expiresAt)) return;
    const delay = expiresAt - Date.now();
    if (delay <= 0 || delay > 2_147_483_647) return;
    const timer = window.setTimeout(() => {
      // Reload from the server; the client-side expiry check also applies immediately.
      void (async () => {
        const supabase = getSupabase();
        if (!supabase) return;
        const { data } = await supabase.auth.getSession();
        const currentUser = data.session?.user ?? null;
        if (currentUser && currentUserIdRef.current === currentUser.id) {
          await loadProfile(currentUser);
        }
      })();
    }, delay + 1000);
    return () => window.clearTimeout(timer);
  }, [profile, loadProfile]);

  const signInWithGoogle = useCallback(async (): Promise<{ error: string | null }> => {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Accounts are not configured for this build.' };
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl('app/billing'),
          queryParams: { prompt: 'select_account' },
        },
      });
      return { error: error ? error.message : null };
    } catch (error) {
      return { error: errorMessage(error, 'Could not start Google sign-in.') };
    }
  }, []);

  const signInWithEmail = useCallback(async (rawEmail: string): Promise<{ error: string | null }> => {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Accounts are not configured for this build.' };
    const email = rawEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: 'Enter a valid email address.' };
    }
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: getAuthRedirectUrl('app/billing'),
          shouldCreateUser: true,
        },
      });
      return { error: error ? error.message : null };
    } catch (error) {
      return { error: errorMessage(error, 'Could not send the sign-in email.') };
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    try {
      await supabase?.auth.signOut();
    } finally {
      currentUserIdRef.current = null;
      setSession(null);
      setUser(null);
      setProfile(null);
      setBillingConfig(null);
      setProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const currentUser = data.session?.user ?? null;
    if (!currentUser) {
      setProfile(null);
      return;
    }
    await loadProfile(currentUser);
  }, [loadProfile]);

  const refreshBillingConfig = useCallback(async () => {
    const userId = currentUserIdRef.current;
    if (!userId) return;
    await loadBillingConfig(userId);
  }, [loadBillingConfig]);

  const planId: Plan = getEffectivePlan(profile);
  const isPro = planId === 'pro';

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: authConfigured,
      loading,
      session,
      user,
      email: user?.email ?? null,
      profile,
      profileLoading,
      planId,
      isPro,
      planExpiresAt: profile?.planExpiresAt ?? null,
      billingConfig,
      signInWithGoogle,
      signInWithEmail,
      signOut,
      refreshProfile,
      refreshBillingConfig,
    }),
    [
      loading,
      session,
      user,
      profile,
      profileLoading,
      planId,
      isPro,
      billingConfig,
      signInWithGoogle,
      signInWithEmail,
      signOut,
      refreshProfile,
      refreshBillingConfig,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

/**
 * Same as useAuth, but returns null outside AuthProvider. Used by shared
 * components and tests that can render without the full provider tree.
 */
export function useAuthOptional(): AuthContextValue | null {
  return useContext(AuthContext);
}
