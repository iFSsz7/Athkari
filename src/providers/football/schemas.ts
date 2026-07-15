import { z } from 'zod';

/**
 * Schemas for the *raw* wire shape returned by a provider adapter (mock or remote) — deliberately
 * close to the Supabase table columns in DATABASE.md so the same schemas validate both the mock
 * fixtures and whatever an Edge Function returns. Domain-shaped, camelCase types live in
 * types.ts; normalize.ts maps raw -> domain after validation.
 */

const localizedTextSchema = z.object({ ar: z.string().min(1), en: z.string().min(1) });

export const rawQualificationRuleSchema = z.object({
  type: z.enum(['continental', 'relegation', 'other']),
  from: z.number().int().positive(),
  to: z.number().int().positive(),
  label: localizedTextSchema,
  color: z.string().min(1),
});

export const rawCompetitionSchema = z.object({
  id: z.string().min(1),
  provider_id: z.string().nullable().optional(),
  name: localizedTextSchema,
  short_name: localizedTextSchema,
  country: z.string().min(1),
  logo_url: z.string().nullable().optional(),
  qualification_rules: z.array(rawQualificationRuleSchema).default([]),
  current_season_id: z.string().nullable().optional(),
});

export const rawVenueSchema = z.object({
  id: z.string().min(1),
  name: localizedTextSchema,
  city: localizedTextSchema,
  capacity: z.number().int().positive().nullable().optional(),
});

export const rawTeamSchema = z.object({
  id: z.string().min(1),
  provider_id: z.string().nullable().optional(),
  name: localizedTextSchema,
  short_name: localizedTextSchema,
  badge_url: z.string().nullable().optional(),
  is_saudi_club: z.boolean().default(true),
});

export const rawPlayerSchema = z.object({
  id: z.string().min(1),
  name: localizedTextSchema,
  position: z.enum(['GK', 'DF', 'MF', 'FW']).nullable().optional(),
  shirt_number: z.number().int().positive().nullable().optional(),
  nationality: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
});

export const rawTeamDetailsSchema = rawTeamSchema.extend({
  venue: rawVenueSchema.nullable().optional(),
  founded_year: z.number().int().positive().nullable().optional(),
  league_position: z.number().int().positive().nullable().optional(),
  points: z.number().int().nonnegative().nullable().optional(),
  form: z
    .array(z.enum(['W', 'D', 'L']))
    .nullable()
    .optional(),
  squad: z.array(rawPlayerSchema).nullable().optional(),
});

const fixtureStatusSchema = z.enum([
  'scheduled',
  'live',
  'halftime',
  'finished',
  'postponed',
  'cancelled',
  'abandoned',
]);

export const rawFixtureSchema = z.object({
  id: z.string().min(1),
  provider_id: z.string().nullable().optional(),
  competition_id: z.string().min(1),
  season_id: z.string().min(1),
  round: z.string().nullable().optional(),
  kickoff_utc: z.string().min(1),
  status: fixtureStatusSchema,
  status_minute: z.number().int().nonnegative().nullable().optional(),
  venue: rawVenueSchema.nullable().optional(),
  home_team: rawTeamSchema,
  away_team: rawTeamSchema,
  home_score: z.number().int().nonnegative().nullable().optional(),
  away_score: z.number().int().nonnegative().nullable().optional(),
  home_score_ht: z.number().int().nonnegative().nullable().optional(),
  away_score_ht: z.number().int().nonnegative().nullable().optional(),
  home_red_cards: z.number().int().nonnegative().nullable().optional(),
  away_red_cards: z.number().int().nonnegative().nullable().optional(),
});

export const rawFixtureEventSchema = z.object({
  id: z.string().min(1),
  fixture_id: z.string().min(1),
  team_id: z.string().nullable().optional(),
  type: z.enum([
    'goal',
    'own_goal',
    'penalty_goal',
    'penalty_missed',
    'yellow_card',
    'second_yellow_card',
    'red_card',
    'substitution',
    'var',
    'kickoff',
    'halftime',
    'fulltime',
    'other',
  ]),
  minute: z.number().int().nonnegative(),
  added_time: z.number().int().nonnegative().nullable().optional(),
  player: z.object({ id: z.string(), name: localizedTextSchema }).nullable().optional(),
  related_player: z.object({ id: z.string(), name: localizedTextSchema }).nullable().optional(),
  detail: z.string().nullable().optional(),
});

export const rawFixtureStatisticsSchema = z.object({
  team_id: z.string().min(1),
  formation: z.string().nullable().optional(),
  possession_pct: z.number().min(0).max(100).nullable().optional(),
  shots_total: z.number().int().nonnegative().nullable().optional(),
  shots_on_target: z.number().int().nonnegative().nullable().optional(),
  corners: z.number().int().nonnegative().nullable().optional(),
  fouls: z.number().int().nonnegative().nullable().optional(),
  offsides: z.number().int().nonnegative().nullable().optional(),
  saves: z.number().int().nonnegative().nullable().optional(),
  yellow_cards: z.number().int().nonnegative().nullable().optional(),
  red_cards: z.number().int().nonnegative().nullable().optional(),
});

export const rawLineupPlayerSchema = z.object({
  player: rawPlayerSchema,
  role: z.enum(['starter', 'substitute']),
  position: z.string().nullable().optional(),
  is_captain: z.boolean().default(false),
  formation_slot: z.string().nullable().optional(),
});

export const rawTeamLineupSchema = z.object({
  team_id: z.string().min(1),
  formation: z.string().nullable().optional(),
  starters: z.array(rawLineupPlayerSchema),
  substitutes: z.array(rawLineupPlayerSchema),
});

export const rawStandingRowSchema = z.object({
  position: z.number().int().positive(),
  team: rawTeamSchema,
  played: z.number().int().nonnegative(),
  won: z.number().int().nonnegative(),
  drawn: z.number().int().nonnegative(),
  lost: z.number().int().nonnegative(),
  goals_for: z.number().int().nonnegative(),
  goals_against: z.number().int().nonnegative(),
  points: z.number().int().nonnegative(),
  form: z
    .array(z.enum(['W', 'D', 'L']))
    .nullable()
    .optional(),
});

export const rawHeadToHeadFixtureSchema = z.object({
  fixture_id: z.string().min(1),
  kickoff_utc: z.string().min(1),
  status: fixtureStatusSchema,
  home_team: rawTeamSchema,
  away_team: rawTeamSchema,
  home_score: z.number().int().nonnegative().nullable().optional(),
  away_score: z.number().int().nonnegative().nullable().optional(),
});

export type RawCompetition = z.infer<typeof rawCompetitionSchema>;
export type RawVenue = z.infer<typeof rawVenueSchema>;
export type RawTeam = z.infer<typeof rawTeamSchema>;
export type RawTeamDetails = z.infer<typeof rawTeamDetailsSchema>;
export type RawPlayer = z.infer<typeof rawPlayerSchema>;
export type RawFixture = z.infer<typeof rawFixtureSchema>;
export type RawFixtureEvent = z.infer<typeof rawFixtureEventSchema>;
export type RawFixtureStatistics = z.infer<typeof rawFixtureStatisticsSchema>;
export type RawTeamLineup = z.infer<typeof rawTeamLineupSchema>;
export type RawStandingRow = z.infer<typeof rawStandingRowSchema>;
export type RawHeadToHeadFixture = z.infer<typeof rawHeadToHeadFixtureSchema>;
