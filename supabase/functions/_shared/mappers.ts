/** Maps DB rows (see DATABASE.md) to the raw wire shape validated by src/providers/football/schemas.ts. */

export interface DbTeamRow {
  id: string;
  provider_id: string | null;
  name_ar: string;
  name_en: string;
  short_name_ar: string | null;
  short_name_en: string | null;
  badge_url: string | null;
  is_saudi_club: boolean;
}

export function mapTeam(row: DbTeamRow) {
  return {
    id: row.id,
    provider_id: row.provider_id,
    name: { ar: row.name_ar, en: row.name_en },
    short_name: { ar: row.short_name_ar ?? row.name_ar, en: row.short_name_en ?? row.name_en },
    badge_url: row.badge_url,
    is_saudi_club: row.is_saudi_club,
  };
}

export interface DbVenueRow {
  id: string;
  name_ar: string;
  name_en: string;
  city_ar: string | null;
  city_en: string | null;
  capacity: number | null;
}

export function mapVenue(row: DbVenueRow | null) {
  if (!row) return null;
  return {
    id: row.id,
    name: { ar: row.name_ar, en: row.name_en },
    city: { ar: row.city_ar ?? '', en: row.city_en ?? '' },
    capacity: row.capacity,
  };
}

export interface DbFixtureRow {
  id: string;
  provider_id: string | null;
  competition_id: string;
  season_id: string;
  round: string | null;
  kickoff_at: string;
  status: string;
  status_minute: number | null;
  home_score: number | null;
  away_score: number | null;
  home_score_ht: number | null;
  away_score_ht: number | null;
  home_team: DbTeamRow;
  away_team: DbTeamRow;
  venue: DbVenueRow | null;
  home_red_cards?: number | null;
  away_red_cards?: number | null;
}

export function mapFixture(row: DbFixtureRow) {
  return {
    id: row.id,
    provider_id: row.provider_id,
    competition_id: row.competition_id,
    season_id: row.season_id,
    round: row.round,
    kickoff_utc: row.kickoff_at,
    status: row.status,
    status_minute: row.status_minute,
    venue: mapVenue(row.venue),
    home_team: mapTeam(row.home_team),
    away_team: mapTeam(row.away_team),
    home_score: row.home_score,
    away_score: row.away_score,
    home_score_ht: row.home_score_ht,
    away_score_ht: row.away_score_ht,
    home_red_cards: row.home_red_cards ?? null,
    away_red_cards: row.away_red_cards ?? null,
  };
}
