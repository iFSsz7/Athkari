import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';

/**
 * Optional inbound webhook receiver for providers that support push-style updates (e.g.
 * Sportmonks' webhook plans) instead of (or in addition to) polling via fixtures-sync. Not
 * required for MVP — fixtures-sync/fixture-details-sync (polling) work standalone.
 *
 * Before enabling this in production:
 *   1. Set PROVIDER_WEBHOOK_SECRET via `supabase secrets set`.
 *   2. Verify the vendor's signature header below (`verifyWebhookSignature` is a placeholder —
 *      implement per the chosen vendor's documented signing scheme, e.g. HMAC-SHA256 over the
 *      raw body).
 *   3. Map the vendor's webhook payload shape into the same upsert calls fixtures-sync uses.
 */

function verifyWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  // TODO: implement the vendor's actual signature scheme. Never process an unverified payload.
  void rawBody;
  void signatureHeader;
  void secret;
  return false;
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const secret = Deno.env.get('PROVIDER_WEBHOOK_SECRET');
  if (!secret) return errorResponse('Webhook not configured', 501);

  const rawBody = await req.text();
  const signature = req.headers.get('x-webhook-signature');
  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return errorResponse('Invalid webhook signature', 401);
  }

  const admin = createServiceRoleClient();
  await admin.from('provider_sync_logs').insert({
    job_name: 'provider-webhook',
    status: 'success',
    started_at: new Date().toISOString(),
    finished_at: new Date().toISOString(),
    records_processed: 0,
    error_message: 'Webhook received but payload mapping is not yet implemented for a chosen vendor.',
  });

  return jsonResponse({ ok: true });
});
