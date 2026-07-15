import { normalizeFixture, normalizeTeam, validateAndNormalizeList } from '@/providers/football/normalize';
import { rawFixtureSchema, rawTeamSchema } from '@/providers/football/schemas';

const validRawTeam = {
  id: 'team-1',
  provider_id: 'ext-1',
  name: { ar: 'الهلال', en: 'Al-Hilal' },
  short_name: { ar: 'الهلال', en: 'Hilal' },
  badge_url: null,
  is_saudi_club: true,
};

const validRawFixture = {
  id: 'fixture-1',
  provider_id: 'ext-fixture-1',
  competition_id: 'comp-1',
  season_id: 'season-1',
  round: '1',
  kickoff_utc: '2026-03-15T17:00:00.000Z',
  status: 'finished' as const,
  status_minute: null,
  venue: null,
  home_team: validRawTeam,
  away_team: { ...validRawTeam, id: 'team-2', name: { ar: 'النصر', en: 'Al-Nassr' } },
  home_score: 2,
  away_score: 1,
  home_score_ht: 1,
  away_score_ht: 0,
  home_red_cards: null,
  away_red_cards: null,
};

describe('normalizeTeam', () => {
  it('maps a raw team to the provider-agnostic domain shape', () => {
    const team = normalizeTeam(rawTeamSchema.parse(validRawTeam));
    expect(team).toEqual({
      id: 'team-1',
      providerId: 'ext-1',
      name: { ar: 'الهلال', en: 'Al-Hilal' },
      shortName: { ar: 'الهلال', en: 'Hilal' },
      badgeUrl: null,
      isSaudiClub: true,
    });
  });
});

describe('normalizeFixture', () => {
  it('maps a raw finished fixture, including scores and null red cards', () => {
    const fixture = normalizeFixture(rawFixtureSchema.parse(validRawFixture));
    expect(fixture.status).toBe('finished');
    expect(fixture.home.score).toBe(2);
    expect(fixture.away.score).toBe(1);
    expect(fixture.redCards).toBeNull();
    expect(fixture.venue).toBeNull();
  });

  it('exposes red card counts only when the provider actually reported them', () => {
    const withRedCards = normalizeFixture(
      rawFixtureSchema.parse({ ...validRawFixture, home_red_cards: 1, away_red_cards: 0 }),
    );
    expect(withRedCards.redCards).toEqual({ home: 1, away: 0 });
  });
});

describe('validateAndNormalizeList', () => {
  it('normalizes every valid item', () => {
    const result = validateAndNormalizeList(
      [validRawTeam, { ...validRawTeam, id: 'team-2' }],
      rawTeamSchema,
      normalizeTeam,
      'team',
    );
    expect(result).toHaveLength(2);
  });

  it('drops invalid items instead of throwing or fabricating data', () => {
    const invalidTeam = { id: 'bad-team' }; // missing required fields
    const result = validateAndNormalizeList([validRawTeam, invalidTeam], rawTeamSchema, normalizeTeam, 'team');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('team-1');
  });

  it('returns an empty array when every item is invalid, never throwing', () => {
    const result = validateAndNormalizeList([{}, { foo: 'bar' }], rawTeamSchema, normalizeTeam, 'team');
    expect(result).toEqual([]);
  });
});
