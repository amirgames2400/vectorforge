export interface ZarinpalConfig {
  merchantId: string;
  amountIrr: number;
}

/**
 * Zarinpal is enabled only when both the merchant id (36-char UUID from the
 * Zarinpal panel) and a positive rial amount are configured as secrets.
 */
export function getZarinpalConfig(): ZarinpalConfig | null {
  const merchantId = (Deno.env.get('ZARINPAL_MERCHANT_ID') ?? '').trim();
  const amountRaw = (Deno.env.get('ZARINPAL_AMOUNT_IRR') ?? '').trim();
  if (!merchantId || !/^\d+$/.test(amountRaw)) return null;
  const amountIrr = Number(amountRaw);
  if (!Number.isSafeInteger(amountIrr) || amountIrr < 1000) return null;
  return { merchantId, amountIrr };
}

export function isZarinpalSandbox(): boolean {
  return (Deno.env.get('ZARINPAL_SANDBOX') ?? '').toLowerCase() === 'true';
}

export function zarinpalBase(): string {
  return isZarinpalSandbox() ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';
}

export function startPayUrl(authority: string): string {
  return `${zarinpalBase()}/pg/StartPay/${encodeURIComponent(authority)}`;
}

interface ZarinpalErrorPayload {
  code?: unknown;
  message?: unknown;
}

interface ZarinpalEnvelope {
  data?: unknown;
  errors?: unknown;
}

function zarinpalErrorMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const errors = (payload as ZarinpalEnvelope).errors;
  if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return null;
  const message = (errors as ZarinpalErrorPayload).message;
  return typeof message === 'string' && message.trim() ? message.trim() : null;
}

async function postJson(url: string, body: Record<string, unknown>): Promise<{
  ok: boolean;
  payload: unknown;
}> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  return { ok: response.ok, payload };
}

/** Create a Zarinpal payment request and return its authority token. */
export async function requestZarinpalPayment(input: {
  merchantId: string;
  amountIrr: number;
  callbackUrl: string;
  description: string;
  email?: string;
}): Promise<{ authority: string }> {
  const metadata = input.email ? { email: input.email } : undefined;
  const { ok, payload } = await postJson(`${zarinpalBase()}/pg/v4/payment/request.json`, {
    merchant_id: input.merchantId,
    amount: input.amountIrr,
    callback_url: input.callbackUrl,
    description: input.description,
    ...(metadata ? { metadata } : {}),
  });

  const envelope = (payload && typeof payload === 'object' ? payload : {}) as ZarinpalEnvelope;
  const data =
    envelope.data && typeof envelope.data === 'object' && !Array.isArray(envelope.data)
      ? (envelope.data as Record<string, unknown>)
      : null;
  const authority = typeof data?.authority === 'string' ? data.authority : null;
  const code = typeof data?.code === 'number' ? data.code : null;

  if (!ok || code !== 100 || !authority) {
    throw new Error(zarinpalErrorMessage(payload) || 'Zarinpal did not accept the payment request.');
  }
  return { authority };
}

export interface ZarinpalVerifyOutcome {
  /** Zarinpal result code: 100 verified, 101 already verified, negative = failed. */
  code: number | null;
  refId: string | null;
  message: string | null;
  /** False when the request could not reach Zarinpal or returned non-JSON. */
  reachable: boolean;
}

/** Verify a payment authority and amount with Zarinpal. */
export async function verifyZarinpalPayment(input: {
  merchantId: string;
  amountIrr: number;
  authority: string;
}): Promise<ZarinpalVerifyOutcome> {
  try {
    const { payload } = await postJson(`${zarinpalBase()}/pg/v4/payment/verify.json`, {
      merchant_id: input.merchantId,
      amount: input.amountIrr,
      authority: input.authority,
    });

    if (!payload || typeof payload !== 'object') {
      return { code: null, refId: null, message: 'Invalid response from Zarinpal.', reachable: true };
    }

    const envelope = payload as ZarinpalEnvelope;
    const data =
      envelope.data && typeof envelope.data === 'object' && !Array.isArray(envelope.data)
        ? (envelope.data as Record<string, unknown>)
        : null;
    const errors =
      envelope.errors && typeof envelope.errors === 'object' && !Array.isArray(envelope.errors)
        ? (envelope.errors as ZarinpalErrorPayload)
        : null;

    const dataCode = typeof data?.code === 'number' ? data.code : null;
    const errorCode = typeof errors?.code === 'number' ? errors.code : null;
    const code = dataCode ?? errorCode;
    const refId =
      data?.ref_id !== undefined && data?.ref_id !== null ? String(data.ref_id) : null;
    const message =
      zarinpalErrorMessage(payload) ??
      (typeof errors?.message === 'string' ? errors.message : null);

    return { code, refId, message, reachable: true };
  } catch {
    return { code: null, refId: null, message: 'Could not reach Zarinpal.', reachable: false };
  }
}
