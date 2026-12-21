import {
  adminClient,
  errorResponse,
  isAdminEmail,
  jsonResponse,
  preflight,
  readJson,
  requireUser,
} from '../_shared/http.ts';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('Method not allowed.', 405);

  try {
    const admin = adminClient();
    const auth = await requireUser(req, admin);
    if ('response' in auth) return auth.response;
    const user = auth.user;

    if (!isAdminEmail(user.email)) {
      return errorResponse('Admin access is required.', 403);
    }

    const body = await readJson(req);
    const action = typeof body.action === 'string' ? body.action : '';

    if (action === 'list') {
      const { data, error } = await admin
        .from('payment_requests')
        .select(
          'id, user_id, user_email, provider, plan_days, amount_usd, currency, amount_irr, crypto_asset, crypto_network, tx_hash, status, user_note, admin_note, created_at, reviewed_at',
        )
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) {
        console.error('admin-review-payment list failed', error);
        return errorResponse('Could not load payment requests.', 500);
      }
      return jsonResponse({ requests: data ?? [] });
    }

    if (action === 'approve' || action === 'reject') {
      const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';
      if (!UUID_PATTERN.test(requestId)) {
        return errorResponse('Invalid payment request id.', 400);
      }
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
      const rpcName = action === 'approve' ? 'approve_payment_request' : 'reject_payment_request';
      const { data, error } = await admin.rpc(rpcName, {
        p_request_id: requestId,
        p_admin_email: user.email ?? 'admin',
        p_note: note || null,
      });

      if (error) {
        const message = error.message ?? '';
        if (message.includes('not found')) {
          return errorResponse('Payment request not found.', 404);
        }
        if (message.includes('already')) {
          return errorResponse(message, 409);
        }
        console.error('admin-review-payment rpc failed', error);
        return errorResponse('Could not update the payment request.', 500);
      }

      const result = (data ?? {}) as { plan_expires_at?: string | null };
      return jsonResponse({
        ok: true,
        ...(action === 'approve' ? { planExpiresAt: result.plan_expires_at ?? null } : {}),
      });
    }

    return errorResponse('Unknown action.', 400);
  } catch (error) {
    console.error('admin-review-payment failed', error);
    return errorResponse('Could not process the request right now.', 500);
  }
});
