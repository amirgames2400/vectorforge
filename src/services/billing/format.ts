import type { ZarinpalVerifyResult } from './api';

export function formatToman(amountIrr: number | null): string {
  if (amountIrr === null) return '';
  return `${Math.round(amountIrr / 10).toLocaleString('en-US')} Toman`;
}

export function formatBillingDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function pendingZarinpalCallbackMessage(
  result: Pick<ZarinpalVerifyResult, 'planExpiresAt' | 'status'>,
): string {
  const expiry = result.planExpiresAt
    ? ` until ${formatBillingDateTime(result.planExpiresAt)}`
    : '';
  if (result.status === 'already_approved') {
    return `This payment was already confirmed. Pro is active${expiry}.`;
  }
  return `Payment confirmed — Pro is active${expiry}.`;
}
