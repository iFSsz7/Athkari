import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { mapFixture, mapTeam, type DbFixtureRow, type DbTeamRow } from '../_shared/mappers.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

const FIXTURE_SELECT = `
  id, provider_id, competition_id, season_id, round, kickoff_at, status, status_minute,
  home_score, away_score, home_score_ht, away_score_ht, home_team_id, away_team_id,
  home_team:teams!fixtures_home_team_id_fkey(id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club),
  away_team:teams!fixtures_away_team_id_fkey(id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club),
  venue:venues(id, name_ar, name_en, city_ar, city_en, capacity)
`;

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const { fixtureId } = await req.json().catch(() => ({}));
    if (!fixtureId || typeof fixtureId !== 'string') return errorResponse('fixtureId is required');

    const admin = createServiceRoleClient();

    const { data: fixtureRow, error: fixtureError } = await withTimeout(
      admin.from('fixtures').select(FIXTURE_SELECT).eq('id', fixtureId).single(),
      8000,
    );
    if (fixtureError || !fixtureRow) return errorResponse('Fixture not found', 404);
    const fixture = mapFixture(fixtureRow as unknown as DbFixtureRow);

    const [{ data: eventRows }, { data: statRows }, { data: lineupRows }, { data: h2hRows }] = await Promise.all([
      admin
        .from('fixture_events')
        .select(
          'id, fixture_id, team_id, type, minute, added_time, detail, player:players!fixture_events_player_id_fkey(id, name_ar, name_en), related_player:players!fixture_events_related_player_id_fkey(id, name_ar, name_en)',
        )
        .eq('fixture_id', fixtureId)
        .order('minute', { ascending: true }),
      admin.from('fixture_statistics').select('*').eq('fixture_id', fixtureId),
      admin
        .from('lineups')
        .select(
          'team_id, role, position, formation_slot, is_captain, player:players(id, name_ar, name_en, position, shirt_number, nationality, photo_url)',
        )
        .eq('fixture_id', fixtureId),
      admin
        .from('fixtures')
        .select(
          'id, kickoff_at, status, home_score, away_score, home_team:teams!fixtures_home_team_id_fkey(id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club, provider_id), away_team:teams!fixtures_away_team_id_fkey(id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club, provider_id)',
        )
        .neq('id', fixtureId)
        .eq('status', 'finished')
        .or(`home_team_id.eq.${fixtureRow.home_team_id},away_team_id.eq.${fixtureRow.home_team_id}`)
        .or(`home_team_id.eq.${fixtureRow.away_team_id},away_team_id.eq.${fixtureRow.away_team_id}`)
        .order('kickoff_at', { ascending: false })
        .limit(5),
    ]);

    const events = (eventRows ?? []).map((row: Record<string, unknown>) => ({
      id: row.id,
      fixture_id: row.fixture_id,
      team_id: row.team_id,
      type: row.type,
      minute: row.minute,
      added_time: row.added_time,
      detail: row.detail,
      player: row.player
        ? {
            id: (row.player as DbTeamRow).id,
            name: { ar: (row.player as any).name_ar, en: (row.player as any).name_en },
          }
        : null,
      related_player: row.related_player
        ? {
            id: (row.related_player as any).id,
            name: { ar: (row.related_player as any).name_ar, en: (row.related_player as any).name_en },
          }
        : null,
    }));

    const statistics =
      statRows && statRows.length > 0
        ? statRows.map((row: Record<string, unknown>) => ({
            team_id: row.team_id,
            formation: row.formation,
            possession_pct: row.possession_pct,
            shots_total: row.shots_total,
            shots_on_target: row.shots_on_target,
            corners: row.corners,
            fouls: row.fouls,
            offsides: row.offsides,
            saves: row.saves,
            yellow_cards: row.yellow_cards,
            red_cards: row.red_cards,
          }))
        : null;

    const lineupsByTeam = new Map<
      string,
      { team_id: string; formation: null; starters: unknown[]; substitutes: unknown[] }
    >();
    for (const row of (lineupRows ?? []) as Record<string, unknown>[]) {
      const teamId = row.team_id as string;
      if (!lineupsByTeam.has(teamId))
        lineupsByTeam.set(teamId, { team_id: teamId, formation: null, starters: [], substitutes: [] });
      const entry = lineupsByTeam.get(teamId)!;
      const playerRow = row.player as any;
      const mappedPlayer = {
        player: {
          id: playerRow.id,
          name: { ar: playerRow.name_ar, en: playerRow.name_en },
          position: playerRow.position,
          shirt_number: playerRow.shirt_number,
          nationality: playerRow.nationality,
          photo_url: playerRow.photo_url,
        },
        role: row.role,
        position: row.position,
        is_captain: row.is_captain,
        formation_slot: row.formation_slot,
      };
      if (row.role === 'starter') entry.starters.push(mappedPlayer);
      else entry.substitutes.push(mappedPlayer);
    }
    const lineups = lineupsByTeam.size > 0 ? Array.from(lineupsByTeam.values()) : null;

    const headToHead =
      h2hRows && h2hRows.length > 0
        ? h2hRows.map((row: Record<string, unknown>) => ({
            fixture_id: row.id,
            kickoff_utc: row.kickoff_at,
            status: row.status,
            home_team: mapTeam(row.home_team as DbTeamRow),
            away_team: mapTeam(row.away_team as DbTeamRow),
            home_score: row.home_score,
            away_score: row.away_score,
          }))
        : null;

    return jsonResponse({ fixture, events, statistics, lineups, headToHead });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load fixture details', 500);
  }
});
