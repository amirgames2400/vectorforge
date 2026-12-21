import type { Plan } from '@/types';
import type { AccountProfile } from '@/types/account';

/**
 * Resolve the plan that the UI is allowed to use. Pro is active only while the
 * server-provided profile says "pro" and its expiry is still in the future.
 * A missing/invalid profile or expiry always falls back to Free.
 */
export function getEffectivePlan(
  profile: AccountProfile | null | undefined,
  now: number = Date.now(),
): Plan {
  if (!profile || profile.plan !== 'pro') return 'free';
  if (profile.planExpiresAt === null) return 'pro';
  const expiresAt = Date.parse(profile.planExpiresAt);
  if (!Number.isFinite(expiresAt)) return 'free';
  return expiresAt > now ? 'pro' : 'free';
}
