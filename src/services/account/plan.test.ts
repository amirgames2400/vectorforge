import { describe, expect, it } from 'vitest';
import { getEffectivePlan } from './plan';
import type { AccountProfile } from '@/types/account';

const NOW = Date.parse('2026-12-21T12:00:00.000Z');

function profile(overrides: Partial<AccountProfile> = {}): AccountProfile {
  return {
    id: 'user-1',
    email: 'user@example.com',
    plan: 'pro',
    planExpiresAt: '2027-01-20T12:00:00.000Z',
    planSource: 'payment:zarinpal',
    ...overrides,
  };
}

describe('getEffectivePlan', () => {
  it('returns free when there is no profile', () => {
    expect(getEffectivePlan(null, NOW)).toBe('free');
    expect(getEffectivePlan(undefined, NOW)).toBe('free');
  });

  it('returns free for an explicit free profile even with a future expiry', () => {
    expect(getEffectivePlan(profile({ plan: 'free' }), NOW)).toBe('free');
  });

  it('returns pro for an active unexpired profile', () => {
    expect(getEffectivePlan(profile(), NOW)).toBe('pro');
  });

  it('returns free once the expiry has passed', () => {
    expect(getEffectivePlan(profile({ planExpiresAt: '2026-12-21T11:59:59.000Z' }), NOW)).toBe(
      'free',
    );
  });

  it('treats the exact expiry instant as expired', () => {
    expect(getEffectivePlan(profile({ planExpiresAt: '2026-12-21T12:00:00.000Z' }), NOW)).toBe(
      'free',
    );
  });

  it('allows a pro profile with no expiry set', () => {
    expect(getEffectivePlan(profile({ planExpiresAt: null }), NOW)).toBe('pro');
  });

  it('falls back to free for an unparseable expiry', () => {
    expect(getEffectivePlan(profile({ planExpiresAt: 'not-a-date' }), NOW)).toBe('free');
  });
});
