import {
  adminClient,
  errorResponse,
  jsonResponse,
  preflight,
  readJson,
  requireUser,
} from '../_shared/http.ts';
import {
  CRYPTO_ASSETS,
  isCryptoAsset,
  isValidTxHash,
  normalizeTxHash,
  PRO_DAYS,
  PRO_PRICE_USD,
} from '../_shared/plans.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('Method not allowed.', 405);

  try {
    const admin = adminClient();
    const auth = await requireUser(req, admin);
    if ('response' in auth) return auth.response;
    const user = auth.user;

    const body = await readJson(req);
    const requestedAsset = typeof body.asset === 'string' ? body.asset.trim().toUpperCase() : '';
    if (!isCryptoAsset(requestedAsset)) {
      return errorResponse('Choose a supported crypto asset (USDT, ETH, or BTC).', 400);
    }
    const asset = requestedAsset;

    const rawHash = typeof body.txHash === 'string' ? body.txHash.trim() : '';
    if (!isValidTxHash(asset, rawHash)) {
      return errorResponse(
        asset === 'BTC'
          ? 'Enter a valid Bitcoin transaction ID (64 hexadecimal characters).'
          : 'Enter a valid Ethereum transaction hash (0x followed by 64 hexadecimal characters).',
        400,
      );
    }
    const txHash = normalizeTxHash(rawHash);
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

    const { count, error: countError } = await admin
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'pending');
    if (countError) {
      console.error('submit-crypto-payment pending count failed', countError);
      return errorResponse('Could not submit the payment right now. Please try again.', 500);
    }
    if ((count ?? 0) >= 10) {
      return errorResponse(
        'You already have several pending payments. Wait for them to be reviewed before submitting more.',
        429,
      );
    }

    const definition = CRYPTO_ASSETS[asset];
    const { data, error } = await admin
      .from('payment_requests')
      .insert({
        user_id: user.id,
        user_email: user.email ?? null,
        provider: 'crypto',
        plan_days: PRO_DAYS,
        amount_usd: PRO_PRICE_USD,
        currency: asset,
        crypto_asset: asset,
        crypto_network: definition.network,
        tx_hash: txHash,
        provider_ref: txHash,
        status: 'pending',
        user_note: note || null,
      })
      .select('id, status')
      .single();

    if (error || !data?.id) {
      if (error?.code === '23505') {
        return errorResponse(
          'This transaction hash has already been submitted. If you think this is a mistake, contact support.',
          409,
        );
      }
      console.error('submit-crypto-payment insert failed', error);
      return errorResponse('Could not save the payment request. Please try again.', 500);
    }

    return jsonResponse({ requestId: data.id as string, status: 'pending' }, 201);
  } catch (error) {
    console.error('submit-crypto-payment failed', error);
    return errorResponse('Could not submit the payment right now. Please try again.', 500);
  }
});
