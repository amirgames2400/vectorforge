import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export function getEnv(name: string): string {
  return (Deno.env.get(name) ?? '').trim();
}

export function adminClient(): SupabaseClient {
  const url = getEnv('SUPABASE_URL');
  const key = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Supabase environment variables are missing.');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Validate the caller's bearer token and return the auth user. */
export async function requireUser(
  req: Request,
  admin: SupabaseClient,
): Promise<{ user: User } | { response: Response }> {
  const header = req.headers.get('Authorization') ?? req.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match?.[1]?.trim();
  if (!token) return { response: errorResponse('Sign in is required.', 401) };

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return {
      response: errorResponse('Your session is invalid or has expired. Please sign in again.', 401),
    };
  }
  return { user: data.user };
}

export function adminEmails(): string[] {
  const raw = getEnv('ADMIN_EMAILS') || 'amirgames2400@gmail.com';
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | undefined | null): boolean {
  return Boolean(email && adminEmails().includes(email.toLowerCase()));
}

/** Public site base URL, e.g. https://user.github.io/vectorforge (no trailing slash). */
export function appBaseUrl(): string {
  return getEnv('APP_URL').replace(/\/+$/, '');
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
