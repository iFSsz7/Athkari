import { z } from 'npm:zod@3';

import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { withTimeout } from '../_shared/rateLimit.ts';

/**
 * Sends a push notification for one fixture event to every user who (a) favorited the relevant
 * team and (b) has that notification type enabled (per-team override, else their global default).
 *
 * Intended caller: fixtures-sync / fixture-details-sync, right after detecting a new event —
 * NOT the mobile client directly (this function is not in the app's public surface; protect it
 * behind a Supabase secret / service-role-only invocation, or a signed internal call, before
 * production use).
 *
 * Dedupe: relies on the `notification_events` unique constraint (fixture_id, event_type,
 * event_ref) — see supabase/migrations/0005_devices_and_notifications.sql. If the insert below
 * hits that constraint, the event was already sent and this function returns early.
 *
 * Note: guest (anonymous) devices are not targeted — favorites/notification preferences for
 * guests live only on-device (see ARCHITECTURE.md §3), so server-driven notifications currently
 * require a signed-in account. See NOTIFICATIONS.md for the documented limitation.
 */
const bodySchema = z.object({
  fixtureId: z.string().min(1),
  teamId: z.string().min(1).nullable(),
  eventType: z.enum([
    'matchStartingSoon',
    'matchStarted',
    'goal',
    'redCard',
    'halftime',
    'fulltime',
    'lineupAvailable',
    'matchPostponed',
  ]),
  eventRef: z.string().min(1),
  titleAr: z.string().min(1),
  titleEn: z.string().min(1),
  bodyAr: z.string().min(1),
  bodyEn: z.string().min(1),
});

const EXPO_PUSH_API = 'https://exp.host/--/api/v2/push/send';
const NOTIFICATION_COLUMN: Record<string, string> = {
  matchStartingSoon: 'match_starting_soon',
  matchStarted: 'match_started',
  goal: 'goal',
  redCard: 'red_card',
  halftime: 'halftime',
  fulltime: 'fulltime',
  lineupAvailable: 'lineup_available',
  matchPostponed: 'match_postponed',
};

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return errorResponse(`Invalid request body: ${parsed.error.message}`);
    const { fixtureId, teamId, eventType, eventRef, titleAr, titleEn, bodyAr, bodyEn } = parsed.data;

    const admin = createServiceRoleClient();

    // Dedupe: this insert fails silently (ignoreDuplicates) if we already sent this exact event.
    const { data: inserted, error: dedupeError } = await admin
      .from('notification_events')
      .upsert(
        { fixture_id: fixtureId, event_type: eventType, event_ref: eventRef },
        { onConflict: 'fixture_id,event_type,event_ref', ignoreDuplicates: true },
      )
      .select('id');
    if (dedupeError) throw dedupeError;
    if (!inserted || inserted.length === 0) {
      return jsonResponse({ sent: 0, reason: 'duplicate-event' });
    }

    if (!teamId) return jsonResponse({ sent: 0, reason: 'no-team-scope' });

    const column = NOTIFICATION_COLUMN[eventType];
    const [{ data: favoriteUserIds }, { data: globalPrefs }, { data: teamPrefs }] = await Promise.all([
      admin.from('user_favorite_teams').select('user_id').eq('team_id', teamId),
      admin.from('user_notification_preferences').select(`user_id, ${column}`).is('team_id', null),
      admin.from('user_notification_preferences').select(`user_id, ${column}`).eq('team_id', teamId),
    ]);

    const favoriteIds = new Set((favoriteUserIds ?? []).map((r: Record<string, unknown>) => r.user_id as string));
    const globalByUser = new Map((globalPrefs ?? []).map((r: Record<string, unknown>) => [r.user_id, r[column]]));
    const teamOverrideByUser = new Map((teamPrefs ?? []).map((r: Record<string, unknown>) => [r.user_id, r[column]]));

    const targetUserIds = Array.from(favoriteIds).filter((userId) => {
      const override = teamOverrideByUser.get(userId);
      if (override !== undefined) return Boolean(override);
      const global = globalByUser.get(userId);
      return global === undefined ? true : Boolean(global); // no row yet => defaults apply (see 0004 migration defaults)
    });

    if (targetUserIds.length === 0) return jsonResponse({ sent: 0, reason: 'no-subscribed-users' });

    const { data: tokenRows, error: tokenError } = await admin
      .from('push_tokens')
      .select('expo_push_token, device:devices!inner(user_id)')
      .eq('is_active', true)
      .in('device.user_id', targetUserIds);
    if (tokenError) throw tokenError;

    const tokens = Array.from(
      new Set((tokenRows ?? []).map((r: Record<string, unknown>) => r.expo_push_token as string)),
    );
    if (tokens.length === 0) return jsonResponse({ sent: 0, reason: 'no-active-tokens' });

    const messages = tokens.map((token) => ({
      to: token,
      sound: 'default',
      title: titleAr, // TODO: pick per-recipient locale once profiles.preferred_language is joined in
      body: bodyAr,
      data: { fixtureId, eventType, deepLink: `saudimatch://match/${fixtureId}` },
    }));
    void titleEn;
    void bodyEn;

    const batches: (typeof messages)[] = [];
    for (let i = 0; i < messages.length; i += 100) batches.push(messages.slice(i, i + 100));

    let sent = 0;
    for (const batch of batches) {
      const response = await withTimeout(
        fetch(EXPO_PUSH_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(batch),
        }),
        8000,
      );
      if (response.ok) sent += batch.length;
    }

    return jsonResponse({ sent, targeted: tokens.length });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to send notifications', 500);
  }
});
