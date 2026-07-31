/**
 * Provider-agnostic domain types. The UI depends only on these — never on a specific vendor's
 * response shape. See DATA_PROVIDER_SETUP.md.
 */

export type FixtureStatus = 'scheduled' | 'live' | 'halftime' | 'finished' | 'postponed' | 'cancelled' | 'abandoned';

export const LIVE_FIXTURE_STATUSES: FixtureStatus[] = ['live', 'halftime'];

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface QualificationRule {
  type: 'continental' | 'relegation' | 'other';
  from: number;
  to: number;
  label: LocalizedText;
  color: string;
}

export interface Competition {
  id: string;
  providerId: string | null;
  name: LocalizedText;
  shortName: LocalizedText;
  country: string;
  logoUrl: string | null;
  qualificationRules: QualificationRule[];
  currentSeasonId: string | null;
}

export interface Venue {
  id: string;
  name: LocalizedText;
  city: LocalizedText;
  capacity: number | null;
}

export interface Team {
  id: string;
  providerId: string | null;
  name: LocalizedText;
  shortName: LocalizedText;
  badgeUrl: string | null;
  isSaudiClub: boolean;
}

export interface TeamDetails extends Team {
  venue: Venue | null;
  foundedYear: number | null;
  leaguePosition: number | null;
  points: number | null;
  form: FixtureResult[] | null;
  squad: Player[] | null;
}

export type PlayerPosition = 'GK' | 'DF' | 'MF' | 'FW';

export interface Player {
  id: string;
  name: LocalizedText;
  position: PlayerPosition | null;
  shirtNumber: number | null;
  nationality: string | null;
  photoUrl: string | null;
}

export type FixtureResult = 'W' | 'D' | 'L';

export interface FixtureTeamRef {
  team: Team;
  score: number | null;
  scoreHalfTime: number | null;
}

export interface Fixture {
  id: string;
  providerId: string | null;
  competitionId: string;
  seasonId: string;
  round: string | null;
  kickoffAt: string; // ISO 8601, UTC
  status: FixtureStatus;
  statusMinute: number | null;
  venue: Venue | null;
  home: FixtureTeamRef;
  away: FixtureTeamRef;
  /** Populated only while status is 'live' — number of red cards shown so far, per side. */
  redCards: { home: number; away: number } | null;
}

export type FixtureEventType =
  | 'goal'
  | 'own_goal'
  | 'penalty_goal'
  | 'penalty_missed'
  | 'yellow_card'
  | 'second_yellow_card'
  | 'red_card'
  | 'substitution'
  | 'var'
  | 'kickoff'
  | 'halftime'
  | 'fulltime'
  | 'other';

export interface FixtureEvent {
  id: string;
  fixtureId: string;
  teamId: string | null;
  type: FixtureEventType;
  minute: number;
  addedTime: number | null;
  player: { id: string; name: LocalizedText } | null;
  relatedPlayer: { id: string; name: LocalizedText } | null;
  detail: string | null;
}

export interface FixtureStatistics {
  teamId: string;
  formation: string | null;
  possessionPct: number | null;
  shotsTotal: number | null;
  shotsOnTarget: number | null;
  corners: number | null;
  fouls: number | null;
  offsides: number | null;
  saves: number | null;
  yellowCards: number | null;
  redCards: number | null;
}

export interface LineupPlayer {
  player: Player;
  role: 'starter' | 'substitute';
  position: string | null;
  isCaptain: boolean;
  formationSlot: string | null;
}

export interface TeamLineup {
  teamId: string;
  formation: string | null;
  starters: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface HeadToHeadFixture {
  fixtureId: string;
  kickoffAt: string;
  home: FixtureTeamRef;
  away: FixtureTeamRef;
  status: FixtureStatus;
}

export interface FixtureDetails extends Fixture {
  events: FixtureEvent[];
  statistics: FixtureStatistics[] | null;
  lineups: TeamLineup[] | null;
  headToHead: HeadToHeadFixture[] | null;
}

export interface StandingRow {
  position: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: FixtureResult[] | null;
}

export interface FootballDataProvider {
  getCompetitions(): Promise<Competition[]>;
  getFixturesByDate(dateKey: string, competitionId?: string): Promise<Fixture[]>;
  getLiveFixtures(competitionId?: string): Promise<Fixture[]>;
  getFixtureDetails(fixtureId: string): Promise<FixtureDetails>;
  getStandings(seasonId: string): Promise<StandingRow[]>;
  getTeams(competitionId?: string): Promise<Team[]>;
  getTeamDetails(teamId: string): Promise<TeamDetails>;
  getTeamFixtures(
    teamId: string,
    opts?: { pastLimit?: number; upcomingLimit?: number },
  ): Promise<{ past: Fixture[]; upcoming: Fixture[] }>;
  getLineups(fixtureId: string): Promise<TeamLineup[]>;
  getFixtureEvents(fixtureId: string): Promise<FixtureEvent[]>;
  getFixtureStatistics(fixtureId: string): Promise<FixtureStatistics[]>;
}
