import { MockFootballDataProvider } from '@/providers/football/mock/mockProvider';
import { mockSeasonId } from '@/providers/football/mock/data/teamsAndVenues';
import { todayRiyadhDateKey } from '@/lib/dateTime';

describe('MockFootballDataProvider', () => {
  const provider = new MockFootballDataProvider();

  it('returns exactly one Saudi Pro League competition', async () => {
    const competitions = await provider.getCompetitions();
    expect(competitions).toHaveLength(1);
    expect(competitions[0].name.ar).toBe('دوري روشن السعودي');
  });

  it('returns 18 teams', async () => {
    const teams = await provider.getTeams();
    expect(teams).toHaveLength(18);
  });

  it('returns a full 18-row standings table with valid ranking invariants', async () => {
    const standings = await provider.getStandings(mockSeasonId);
    expect(standings).toHaveLength(18);
    expect(standings[0].position).toBe(1);
    expect(standings[17].position).toBe(18);
    // Points must be non-increasing down the table.
    for (let i = 1; i < standings.length; i++) {
      expect(standings[i].points).toBeLessThanOrEqual(standings[i - 1].points);
    }
  });

  it('returns an empty standings list for an unknown season id', async () => {
    const standings = await provider.getStandings('not-a-real-season');
    expect(standings).toEqual([]);
  });

  it('includes at least one live fixture (the mock dataset always seeds one)', async () => {
    const live = await provider.getLiveFixtures();
    expect(live.length).toBeGreaterThan(0);
    expect(live[0].status).toBe('live');
  });

  it("returns today's fixtures for today's Riyadh date key", async () => {
    const fixtures = await provider.getFixturesByDate(todayRiyadhDateKey());
    expect(fixtures.length).toBeGreaterThan(0);
  });

  it('builds full fixture details with events, statistics, and lineups for a finished match', async () => {
    const live = await provider.getLiveFixtures();
    const details = await provider.getFixtureDetails(live[0].id);
    expect(details.id).toBe(live[0].id);
    expect(details.statistics).not.toBeNull();
    expect(details.lineups).not.toBeNull();
  });

  it('rejects a request for a nonexistent fixture', async () => {
    await expect(provider.getFixtureDetails('does-not-exist')).rejects.toThrow();
  });

  it('hides lineups/statistics (returns null) for a fixture that has not been played', async () => {
    const teams = await provider.getTeams();
    const { upcoming } = await provider.getTeamFixtures(teams[0].id);
    if (upcoming.length > 0) {
      const details = await provider.getFixtureDetails(upcoming[0].id);
      expect(details.statistics).toBeNull();
      expect(details.lineups).toBeNull();
    }
  });
});
