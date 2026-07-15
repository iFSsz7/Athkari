import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';

/**
 * Scheduled job (frequent — every ~15-20s while any fixture is live): syncs events, statistics,
 * and lineups for currently-live fixtures from the provider, then triggers send-notifications for
 * any newly-seen event (goal, red card, etc.) via HTTP call to that function.
 *
 * Same status as fixtures-sync/standings-sync: `fetchFixtureDetailFromProvider` is the seam to
 * fill in once a vendor is chosen. This file proves out the sync-log + upsert + notification-
 * trigger plumbing.
 */

interface ProviderEvent {
  providerEventId: string;
  teamProviderId: string | null;
  type: string;
  minute: number;
  addedTime: number | null;
  playerProviderId: string | null;
  playerNameAr: string | null;
  playerNameEn: string | null;
  detail: string | null;
}

async function fetchFixtureEventsFromProvider(apiKey: string, providerFixtureId: string): Promise<ProviderEvent[]> {
  // TODO: replace with the real provider call once a vendor is contracted.
  void apiKey;
  void providerFixtureId;
  return [];
}

async function notifyNewGoalOrRedCard(
  functionsBaseUrl: string,
  serviceRoleKey: string,
  fixtureId: string,
  teamId: string | null,
  event: ProviderEvent,
) {
  if (event.type !== 'goal' && event.type !== 'penalty_goal' && event.type !== 'red_card') return;
  const eventType = event.type === 'red_card' ? 'redCard' : 'goal';
  const playerName = event.playerNameAr ?? 'لاعب';
  await fetch(`${functionsBaseUrl}/send-notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceRoleKey}` },
    body: JSON.stringify({
      fixtureId,
      teamId,
      eventType,
      eventRef: event.providerEventId,
      titleAr: eventType === 'goal' ? 'هدف!' : 'بطاقة حمراء',
      titleEn: eventType === 'goal' ? 'Goal!' : 'Red card',
      bodyAr: `${playerName} — الدقيقة ${event.minute}`,
      bodyEn: `${event.playerNameEn ?? 'Player'} — minute ${event.minute}`,
    }),
  }).catch(() => undefined); // best-effort: a notification failure must never fail the sync job
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const startedAt = new Date().toISOString();
  const admin = createServiceRoleClient();

  try {
    const apiKey = Deno.env.get('FOOTBALL_API_KEY');
    if (!apiKey) throw new Error('FOOTBALL_API_KEY secret is not configured');

    const { data: liveFixtures, error: liveError } = await admin
      .from('fixtures')
      .select('id, provider_id, home_team_id')
      .in('status', ['live', 'halftime']);
    if (liveError) throw liveError;

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const functionsBaseUrl = `${supabaseUrl}/functions/v1`;

    let recordsProcessed = 0;
    for (const fixture of liveFixtures ?? []) {
      if (!fixture.provider_id) continue;
      const events = await fetchFixtureEventsFromProvider(apiKey, fixture.provider_id);
      if (events.length === 0) continue;

      const { data: existingEvents } = await admin
        .from('fixture_events')
        .select('provider_event_id')
        .eq('fixture_id', fixture.id);
      const existingIds = new Set((existingEvents ?? []).map((e: Record<string, unknown>) => e.provider_event_id));
      const newEvents = events.filter((e) => !existingIds.has(e.providerEventId));

      for (const event of newEvents) {
        const { error: insertError } = await admin.from('fixture_events').insert({
          fixture_id: fixture.id,
          provider_event_id: event.providerEventId,
          team_id: null, // resolved from event.teamProviderId -> teams.id in a real implementation
          type: event.type,
          minute: event.minute,
          added_time: event.addedTime,
          player_name: event.playerNameAr,
          related_player_name: null,
          detail: event.detail,
        });
        if (!insertError) {
          recordsProcessed += 1;
          await notifyNewGoalOrRedCard(functionsBaseUrl, serviceRoleKey, fixture.id, fixture.home_team_id, event);
        }
      }
    }

    await admin.from('provider_sync_logs').insert({
      job_name: 'fixture-details-sync',
      status: 'success',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      records_processed: recordsProcessed,
    });

    return jsonResponse({ ok: true, liveFixtureCount: liveFixtures?.length ?? 0, recordsProcessed });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'fixture-details-sync failed';
    await admin.from('provider_sync_logs').insert({
      job_name: 'fixture-details-sync',
      status: 'failed',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      error_message: message,
    });
    return errorResponse(message, 500);
  }
});
