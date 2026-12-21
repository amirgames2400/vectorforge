import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPendingZarinpalCallback,
  PENDING_ZARINPAL_CALLBACK_KEY,
  readPendingZarinpalCallback,
  savePendingZarinpalCallback,
} from './callback';
import { formatBillingDateTime, formatToman, pendingZarinpalCallbackMessage } from './format';

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe('billing formatting', () => {
  it('converts Rials to Toman for display', () => {
    expect(formatToman(1_000_000)).toBe('100,000 Toman');
    expect(formatToman(4_990_000)).toBe('499,000 Toman');
    expect(formatToman(null)).toBe('');
  });

  it('returns an empty string for invalid dates', () => {
    expect(formatBillingDateTime(null)).toBe('');
    expect(formatBillingDateTime('not-a-date')).toBe('');
  });

  it('formats the Zarinpal callback message with the expiry when present', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T12:00:00.000Z'));

    expect(
      pendingZarinpalCallbackMessage({
        status: 'approved',
        planExpiresAt: '2027-01-20T12:00:00.000Z',
      }),
    ).toContain('Payment confirmed — Pro is active until');

    expect(
      pendingZarinpalCallbackMessage({ status: 'already_approved', planExpiresAt: null }),
    ).toBe('This payment was already confirmed. Pro is active.');
  });
});

describe('pending Zarinpal callback storage', () => {
  it('saves, reads, and clears the pending callback', () => {
    savePendingZarinpalCallback({ authority: 'A000000000000000000000000000000001', status: 'OK' });
    expect(readPendingZarinpalCallback()).toEqual({
      authority: 'A000000000000000000000000000000001',
      status: 'OK',
    });

    clearPendingZarinpalCallback();
    expect(readPendingZarinpalCallback()).toBeNull();
  });

  it('ignores malformed or incomplete payloads', () => {
    localStorage.setItem(PENDING_ZARINPAL_CALLBACK_KEY, '{"status":"OK"}');
    expect(readPendingZarinpalCallback()).toBeNull();

    localStorage.setItem(PENDING_ZARINPAL_CALLBACK_KEY, 'not-json');
    expect(readPendingZarinpalCallback()).toBeNull();
  });
});
