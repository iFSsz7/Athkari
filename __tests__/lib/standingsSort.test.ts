import { sortAndRankStandings, type RankableTeamRow } from '@/lib/standingsSort';

function row(overrides: Partial<RankableTeamRow>): RankableTeamRow {
  return {
    teamId: 'team',
    teamNameAr: 'فريق',
    played: 10,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    ...overrides,
  };
}

describe('sortAndRankStandings', () => {
  it('sorts by points descending first', () => {
    const rows = [row({ teamId: 'a', points: 10 }), row({ teamId: 'b', points: 20 }), row({ teamId: 'c', points: 15 })];
    const ranked = sortAndRankStandings(rows);
    expect(ranked.map((r) => r.teamId)).toEqual(['b', 'c', 'a']);
    expect(ranked.map((r) => r.position)).toEqual([1, 2, 3]);
  });

  it('breaks a points tie using goal difference', () => {
    const rows = [
      row({ teamId: 'a', points: 20, goalsFor: 30, goalsAgainst: 25 }), // GD +5
      row({ teamId: 'b', points: 20, goalsFor: 40, goalsAgainst: 20 }), // GD +20
    ];
    const ranked = sortAndRankStandings(rows);
    expect(ranked.map((r) => r.teamId)).toEqual(['b', 'a']);
    expect(ranked[0].goalDifference).toBe(20);
  });

  it('breaks a points+GD tie using goals scored', () => {
    const rows = [
      row({ teamId: 'a', points: 20, goalsFor: 25, goalsAgainst: 20 }), // GD +5, GF 25
      row({ teamId: 'b', points: 20, goalsFor: 30, goalsAgainst: 25 }), // GD +5, GF 30
    ];
    const ranked = sortAndRankStandings(rows);
    expect(ranked.map((r) => r.teamId)).toEqual(['b', 'a']);
  });

  it('falls back to Arabic team-name order as a final deterministic tiebreak', () => {
    const rows = [
      row({ teamId: 'a', teamNameAr: 'ب فريق', points: 10, goalsFor: 5, goalsAgainst: 5 }),
      row({ teamId: 'b', teamNameAr: 'أ فريق', points: 10, goalsFor: 5, goalsAgainst: 5 }),
    ];
    const ranked = sortAndRankStandings(rows);
    expect(ranked.map((r) => r.teamId)).toEqual(['b', 'a']);
  });

  it('is a pure function that does not mutate its input', () => {
    const rows = [row({ teamId: 'a', points: 10 }), row({ teamId: 'b', points: 20 })];
    const snapshot = JSON.parse(JSON.stringify(rows));
    sortAndRankStandings(rows);
    expect(rows).toEqual(snapshot);
  });
});
