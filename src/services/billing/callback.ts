/**
 * Zarinpal returns the buyer to /app/billing/callback. If their session is not
 * active yet, the authority is saved locally and verified once they sign in.
 */
export const PENDING_ZARINPAL_CALLBACK_KEY = 'vf.zarinpal.callback';

export interface ZarinpalCallbackPayload {
  authority: string;
  status: string;
}

export function savePendingZarinpalCallback(payload: ZarinpalCallbackPayload): void {
  try {
    localStorage.setItem(PENDING_ZARINPAL_CALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be unavailable (private mode); verification still works when signed in.
  }
}

export function readPendingZarinpalCallback(): ZarinpalCallbackPayload | null {
  try {
    const raw = localStorage.getItem(PENDING_ZARINPAL_CALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ZarinpalCallbackPayload>;
    if (typeof parsed.authority !== 'string' || !parsed.authority) return null;
    return {
      authority: parsed.authority,
      status: typeof parsed.status === 'string' ? parsed.status : '',
    };
  } catch {
    return null;
  }
}

export function clearPendingZarinpalCallback(): void {
  try {
    localStorage.removeItem(PENDING_ZARINPAL_CALLBACK_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}
