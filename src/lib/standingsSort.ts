/**
 * Pure standings sorting/ranking logic, kept separate from any data source so it's directly
 * unit-testable (see __tests__/lib/standingsSort.test.ts) and reusable by both the mock provider
 * and (eventually) a real backend sync job.
 *
 * Tie-break order: points desc, goal difference desc, goals for desc, team name (ar) asc.
 */
export interface RankableTeamRow {
  teamId: string;
  teamNameAr: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface RankedTeamRow extends RankableTeamRow {
  position: number;
  goalDifference: number;
}

export function sortAndRankStandings(rows: RankableTeamRow[]): RankedTeamRow[] {
  const withDiff = rows.map((row) => ({ ...row, goalDifference: row.goalsFor - row.goalsAgainst }));

  const sorted = [...withDiff].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamNameAr.localeCompare(b.teamNameAr, 'ar');
  });

  return sorted.map((row, index) => ({ ...row, position: index + 1 }));
}
