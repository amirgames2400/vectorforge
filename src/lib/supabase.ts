import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** True when the public Supabase URL and anon key were provided at build time. */
export const authConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/** Google sign-in is shown only after the Google provider is set up in Supabase. */
export const googleAuthEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true';

let browserClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!authConfigured) return null;
  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storageKey: 'vf.auth.v1',
      },
    });
  }
  return browserClient;
}

/**
 * Absolute URL inside this deployment (including a GitHub Pages base path).
 * OAuth and email magic links return to this address.
 */
export function getAuthRedirectUrl(path = 'app/billing'): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${window.location.origin}${base}${cleanPath}`;
}
