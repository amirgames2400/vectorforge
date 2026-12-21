import {
  adminClient,
  appBaseUrl,
  errorResponse,
  jsonResponse,
  preflight,
  requireUser,
} from '../_shared/http.ts';
import { PRO_DAYS, PRO_PRICE_USD } from '../_shared/plans.ts';
import {
  getZarinpalConfig,
  requestZarinpalPayment,
  startPayUrl,
} from '../_shared/zarinpal.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('Method not allowed.', 405);

  try {
    const admin = adminClient();
    const auth = await requireUser(req, admin);
    if ('response' in auth) return auth.response;
    const user = auth.user;

    const config = getZarinpalConfig();
    if (!config) {
      return errorResponse('Zarinpal payments are not configured yet.', 503);
    }

    const appUrl = appBaseUrl();
    if (!appUrl) {
      return errorResponse('APP_URL is not configured on the server.', 503);
    }

    const { count, error: countError } = await admin
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('provider', 'zarinpal')
      .eq('status', 'pending');
    if (countError) {
      console.error('create-zarinpal-payment pending count failed', countError);
      return errorResponse('Could not start the payment. Please try again.', 500);
    }
    if ((count ?? 0) >= 5) {
      return errorResponse(
        'You already have several pending Zarinpal payments. Complete or wait for them before creating another.',
        429,
      );
    }

    let authority: string;
    try {
      const created = await requestZarinpalPayment({
        merchantId: config.merchantId,
        amountIrr: config.amountIrr,
        callbackUrl: `${appUrl}/app/billing/callback`,
        description: `VectorForge Pro - ${PRO_DAYS} days`,
        ...(user.email ? { email: user.email } : {}),
      });
      authority = created.authority;
    } catch (error) {
      console.error('Zarinpal payment request failed', error);
      return errorResponse(
        error instanceof Error ? error.message : 'Could not start Zarinpal payment.',
        502,
      );
    }

    const { data, error } = await admin
      .from('payment_requests')
      .insert({
        user_id: user.id,
        user_email: user.email ?? null,
        provider: 'zarinpal',
        plan_days: PRO_DAYS,
        amount_usd: PRO_PRICE_USD,
        currency: 'IRR',
        amount_irr: config.amountIrr,
        provider_ref: authority,
        status: 'pending',
      })
      .select('id')
      .single();

    if (error || !data?.id) {
      console.error('create-zarinpal-payment insert failed', error);
      return errorResponse('Could not save the payment request. Please try again.', 500);
    }

    return jsonResponse({
      paymentUrl: startPayUrl(authority),
      requestId: data.id as string,
    });
  } catch (error) {
    console.error('create-zarinpal-payment failed', error);
    return errorResponse('Could not start the payment. Please try again.', 500);
  }
});
