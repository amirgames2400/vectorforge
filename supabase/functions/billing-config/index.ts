import {
  adminClient,
  errorResponse,
  isAdminEmail,
  jsonResponse,
  preflight,
  requireUser,
} from '../_shared/http.ts';
import { PRO_DAYS, PRO_PRICE_USD } from '../_shared/plans.ts';
import { getZarinpalConfig } from '../_shared/zarinpal.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('Method not allowed.', 405);

  try {
    const admin = adminClient();
    const auth = await requireUser(req, admin);
    if ('response' in auth) return auth.response;

    const zarinpal = getZarinpalConfig();
    return jsonResponse({
      zarinpalEnabled: Boolean(zarinpal),
      amountIrr: zarinpal?.amountIrr ?? null,
      isAdmin: isAdminEmail(auth.user.email),
      proDays: PRO_DAYS,
      priceUsd: PRO_PRICE_USD,
    });
  } catch (error) {
    console.error('billing-config failed', error);
    return errorResponse('Could not load billing settings.', 500);
  }
});
