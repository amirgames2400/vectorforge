import { getSupabase } from '@/lib/supabase';
import type {
  BillingConfig,
  PaymentProvider,
  PaymentRequest,
  PaymentStatus,
} from '@/types/account';
import type { CryptoAssetId } from './crypto';

export class BillingApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'BillingApiError';
    this.status = status;
  }
}

interface FunctionErrorWithContext {
  message?: string;
  context?: unknown;
}

async function readFunctionError(error: unknown): Promise<BillingApiError> {
  const candidate = error as FunctionErrorWithContext | null;
  let message = candidate?.message || 'The billing service could not complete the request.';
  let status: number | undefined;
  const context = candidate?.context;

  if (typeof Response !== 'undefined' && context instanceof Response) {
    status = context.status;
    try {
      const payload = (await context.clone().json()) as { error?: unknown };
      if (typeof payload.error === 'string' && payload.error.trim()) message = payload.error;
    } catch {
      // Keep the generic message when the response has no JSON error body.
    }
  }

  return new BillingApiError(message, status);
}

/** Invoke a Supabase Edge Function and surface its JSON `error` message. */
export async function invokeFunction<T>(
  name: string,
  body: Record<string, unknown> = {},
): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) {
    throw new BillingApiError('Accounts and billing are not configured for this build.');
  }

  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) throw await readFunctionError(error);
  if (data === null || data === undefined) {
    throw new BillingApiError('The billing service returned an empty response.');
  }
  return data;
}

export const DEFAULT_BILLING_CONFIG: BillingConfig = {
  zarinpalEnabled: false,
  amountIrr: null,
  isAdmin: false,
  proDays: 30,
  priceUsd: 4.99,
};

/**
 * Billing options are fixed for the crypto-only setup. Admin status comes from
 * the database (`is_billing_admin`), which checks the signed-in email against
 * the server-side allowlist. Zarinpal is intentionally disabled.
 */
export async function fetchBillingConfig(): Promise<BillingConfig> {
  const supabase = getSupabase();
  if (!supabase) return DEFAULT_BILLING_CONFIG;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return DEFAULT_BILLING_CONFIG;

  const { data, error } = await supabase.rpc('is_billing_admin');
  if (error) return DEFAULT_BILLING_CONFIG;

  return { ...DEFAULT_BILLING_CONFIG, isAdmin: data === true };
}

interface RawPaymentRow {
  id: string;
  provider: string;
  plan_days: number;
  amount_usd: number | string | null;
  currency: string;
  amount_irr: number | string | null;
  crypto_asset: string | null;
  crypto_network: string | null;
  tx_hash: string | null;
  status: string;
  user_note: string | null;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  user_email?: string | null;
}

const PAYMENT_COLUMNS =
  'id, provider, plan_days, amount_usd, currency, amount_irr, crypto_asset, crypto_network, tx_hash, status, user_note, admin_note, created_at, reviewed_at';

function mapPaymentRow(row: RawPaymentRow): PaymentRequest {
  const provider: PaymentProvider = row.provider === 'zarinpal' ? 'zarinpal' : 'crypto';
  const status: PaymentStatus =
    row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending';
  const amountIrr =
    row.amount_irr === null || row.amount_irr === undefined ? null : Number(row.amount_irr);

  return {
    id: row.id,
    provider,
    planDays: Number(row.plan_days) || 30,
    amountUsd: Number(row.amount_usd) || 0,
    currency: row.currency,
    amountIrr: amountIrr !== null && Number.isFinite(amountIrr) ? amountIrr : null,
    cryptoAsset: row.crypto_asset,
    cryptoNetwork: row.crypto_network,
    txHash: row.tx_hash,
    status,
    userNote: row.user_note,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
    ...(row.user_email !== undefined ? { userEmail: row.user_email } : {}),
  };
}

/** RLS lets a signed-in user read only their own payment requests. */
export async function fetchMyPayments(): Promise<PaymentRequest[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('payment_requests')
    .select(PAYMENT_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new BillingApiError(error.message);
  return ((data ?? []) as RawPaymentRow[]).map(mapPaymentRow);
}

export async function createZarinpalPayment(): Promise<{ paymentUrl: string; requestId: string }> {
  return invokeFunction<{ paymentUrl: string; requestId: string }>('create-zarinpal-payment');
}

export interface ZarinpalVerifyResult {
  ok: true;
  status: 'approved' | 'already_approved';
  planExpiresAt: string | null;
  refId?: string;
}

export async function verifyZarinpalPayment(
  authority: string,
  cancelled: boolean,
): Promise<ZarinpalVerifyResult> {
  return invokeFunction<ZarinpalVerifyResult>('verify-zarinpal-payment', {
    authority,
    cancelled,
  });
}

function requireSupabase() {
  const supabase = getSupabase();
  if (!supabase) {
    throw new BillingApiError('Accounts and billing are not configured for this build.');
  }
  return supabase;
}

export async function submitCryptoPayment(payload: {
  asset: CryptoAssetId;
  txHash: string;
  note: string;
}): Promise<{ requestId: string; status: 'pending' }> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('submit_crypto_payment', {
    p_asset: payload.asset,
    p_tx_hash: payload.txHash,
    p_note: payload.note,
  });
  if (error) throw new BillingApiError(error.message);

  const result = (data ?? null) as { requestId?: string } | null;
  if (!result?.requestId) {
    throw new BillingApiError('Could not save the payment request. Please try again.');
  }
  return { requestId: result.requestId, status: 'pending' };
}

export async function adminListPayments(): Promise<PaymentRequest[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('admin_list_payment_requests');
  if (error) throw new BillingApiError(error.message);
  return ((data ?? []) as RawPaymentRow[]).map(mapPaymentRow);
}

export async function adminReviewPayment(
  action: 'approve' | 'reject',
  requestId: string,
  note: string,
): Promise<{ ok: true; planExpiresAt?: string | null }> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('admin_review_payment', {
    p_request_id: requestId,
    p_approve: action === 'approve',
    p_note: note,
  });
  if (error) throw new BillingApiError(error.message);

  const result = (data ?? null) as { plan_expires_at?: string | null } | null;
  return {
    ok: true,
    ...(action === 'approve' ? { planExpiresAt: result?.plan_expires_at ?? null } : {}),
  };
}
