import {
  adminClient,
  errorResponse,
  jsonResponse,
  preflight,
  readJson,
  requireUser,
} from '../_shared/http.ts';
import { getZarinpalConfig, verifyZarinpalPayment } from '../_shared/zarinpal.ts';

interface PaymentRow {
  id: string;
  status: string;
  amount_irr: number | string | null;
  provider_ref: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('Method not allowed.', 405);

  try {
    const admin = adminClient();
    const auth = await requireUser(req, admin);
    if ('response' in auth) return auth.response;
    const user = auth.user;

    const body = await readJson(req);
    const authority = typeof body.authority === 'string' ? body.authority.trim() : '';
    const cancelled = body.cancelled === true;
    if (!/^[A-Za-z0-9]{20,64}$/.test(authority)) {
      return errorResponse('Invalid payment authority.', 400);
    }

    const { data: paymentData, error: lookupError } = await admin
      .from('payment_requests')
      .select('id, status, amount_irr, provider_ref')
      .eq('provider', 'zarinpal')
      .eq('provider_ref', authority)
      .eq('user_id', user.id)
      .maybeSingle();
    if (lookupError) {
      console.error('verify-zarinpal-payment lookup failed', lookupError);
      return errorResponse('Could not look up the payment request.', 500);
    }
    if (!paymentData) return errorResponse('Payment request not found.', 404);
    const payment = paymentData as PaymentRow;

    const { data: profileData } = await admin
      .from('profiles')
      .select('plan_expires_at')
      .eq('id', user.id)
      .maybeSingle();
    const currentExpiresAt =
      (profileData as { plan_expires_at?: string | null } | null)?.plan_expires_at ?? null;

    if (payment.status === 'approved') {
      return jsonResponse({
        ok: true,
        status: 'already_approved',
        planExpiresAt: currentExpiresAt,
      });
    }
    if (payment.status === 'rejected') {
      return errorResponse('This payment request was already rejected.', 409);
    }

    if (cancelled) {
      await admin.rpc('reject_payment_request', {
        p_request_id: payment.id,
        p_admin_email: 'zarinpal:automatic',
        p_note: 'Cancelled on Zarinpal',
      });
      return errorResponse('Payment was cancelled on Zarinpal.', 400);
    }

    const config = getZarinpalConfig();
    if (!config) {
      return errorResponse('Zarinpal payments are not configured yet.', 503);
    }

    const amountIrr = Number(payment.amount_irr);
    if (!Number.isSafeInteger(amountIrr) || amountIrr < 1000) {
      console.error('verify-zarinpal-payment invalid stored amount', payment.id);
      return errorResponse('The stored payment amount is invalid.', 500);
    }

    const outcome = await verifyZarinpalPayment({
      merchantId: config.merchantId,
      amountIrr,
      authority: payment.provider_ref ?? authority,
    });

    if (!outcome.reachable) {
      return errorResponse(
        'Could not reach Zarinpal to verify the payment. Your payment is not lost — try again in a moment.',
        502,
      );
    }

    if (outcome.code === 100 || outcome.code === 101) {
      const note = outcome.refId ? `Zarinpal ref ${outcome.refId}` : 'Zarinpal verified';
      const { data: approved, error: approveError } = await admin.rpc(
        'approve_payment_request',
        {
          p_request_id: payment.id,
          p_admin_email: 'zarinpal:automatic',
          p_note: note,
        },
      );

      if (approveError) {
        console.error('verify-zarinpal-payment approve failed', approveError);
        if ((approveError.message ?? '').includes('already approved')) {
          const { data: latest } = await admin
            .from('profiles')
            .select('plan_expires_at')
            .eq('id', user.id)
            .maybeSingle();
          return jsonResponse({
            ok: true,
            status: 'already_approved',
            planExpiresAt:
              (latest as { plan_expires_at?: string | null } | null)?.plan_expires_at ?? null,
            ...(outcome.refId ? { refId: outcome.refId } : {}),
          });
        }
        return errorResponse(
          'Payment was verified, but activating Pro failed. Please contact support with your payment reference.',
          500,
        );
      }

      const result = (approved ?? {}) as { plan_expires_at?: string | null };
      return jsonResponse({
        ok: true,
        status: 'approved',
        planExpiresAt: result.plan_expires_at ?? null,
        ...(outcome.refId ? { refId: outcome.refId } : {}),
      });
    }

    const note = outcome.code !== null
      ? `Zarinpal verification failed (code ${outcome.code})`
      : 'Zarinpal verification failed';
    const { error: rejectError } = await admin.rpc('reject_payment_request', {
      p_request_id: payment.id,
      p_admin_email: 'zarinpal:automatic',
      p_note: note,
    });
    if (rejectError) {
      console.error('verify-zarinpal-payment reject failed', rejectError);
    }

    return errorResponse('Payment was not completed. No Pro access was added.', 400);
  } catch (error) {
    console.error('verify-zarinpal-payment failed', error);
    return errorResponse('Could not verify the payment right now. Please try again.', 500);
  }
});
