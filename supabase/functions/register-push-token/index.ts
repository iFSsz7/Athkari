import { z } from 'npm:zod@3';

import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient, getRequestUserId } from '../_shared/db.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

const bodySchema = z.object({
  deviceIdentifier: z.string().min(1).max(200),
  platform: z.enum(['ios', 'android']),
  expoPushToken: z.string().min(1).max(500),
  appVersion: z.string().max(50).optional(),
  /** Set to false to deactivate a previously-registered token (e.g. on sign-out or opt-out). */
  isActive: z.boolean().optional().default(true),
});

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 20, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(rawBody);
    if (!parsed.success) return errorResponse(`Invalid request body: ${parsed.error.message}`);
    const { deviceIdentifier, platform, expoPushToken, appVersion, isActive } = parsed.data;

    const admin = createServiceRoleClient();
    const userId = await getRequestUserId(req, admin);

    const { data: device, error: deviceError } = await withTimeout(
      admin
        .from('devices')
        .upsert(
          {
            device_identifier: deviceIdentifier,
            platform,
            app_version: appVersion ?? null,
            user_id: userId,
            last_seen_at: new Date().toISOString(),
          },
          { onConflict: 'device_identifier' },
        )
        .select('id')
        .single(),
      8000,
    );
    if (deviceError || !device) throw deviceError ?? new Error('Failed to upsert device');

    const { error: tokenError } = await admin
      .from('push_tokens')
      .upsert(
        {
          device_id: device.id,
          expo_push_token: expoPushToken,
          is_active: isActive,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'expo_push_token' },
      );
    if (tokenError) throw tokenError;

    return jsonResponse({ ok: true });
  } catch (error) {
    // Never log the raw push token or auth header — only a generic failure message.
    return errorResponse(error instanceof Error ? error.message : 'Failed to register push token', 500);
  }
});
