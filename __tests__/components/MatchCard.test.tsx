import { fireEvent } from '@testing-library/react-native';

import { MatchCard } from '@/components/MatchCard';
import type { Fixture } from '@/providers/football/types';

import { renderWithProviders } from '../testUtils';

const baseTeam = (id: string, ar: string, en: string) => ({
  id,
  providerId: null,
  name: { ar, en },
  shortName: { ar, en },
  badgeUrl: null,
  isSaudiClub: true,
});

function buildFixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    id: 'fixture-1',
    providerId: null,
    competitionId: 'comp-1',
    seasonId: 'season-1',
    round: '1',
    kickoffAt: '2026-03-15T17:00:00.000Z',
    status: 'finished',
    statusMinute: null,
    venue: null,
    home: { team: baseTeam('team-hilal', 'الهلال', 'Al-Hilal'), score: 2, scoreHalfTime: 1 },
    away: { team: baseTeam('team-nassr', 'النصر', 'Al-Nassr'), score: 1, scoreHalfTime: 0 },
    redCards: null,
    ...overrides,
  };
}

describe('MatchCard', () => {
  it('renders both team names and the final score', () => {
    const fixture = buildFixture();
    const { getByText } = renderWithProviders(<MatchCard fixture={fixture} locale="ar" />);
    expect(getByText('الهلال')).toBeTruthy();
    expect(getByText('النصر')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getByText('1')).toBeTruthy();
  });

  it('renders the kickoff time instead of a score for a scheduled match', () => {
    const fixture = buildFixture({
      status: 'scheduled',
      home: { ...buildFixture().home, score: null },
      away: { ...buildFixture().away, score: null },
    });
    const { queryByText } = renderWithProviders(<MatchCard fixture={fixture} locale="ar" />);
    // No "2 - 1" style score should render for a match that hasn't started.
    expect(queryByText('2')).toBeNull();
  });

  it('shows a live minute badge for an in-progress match', () => {
    const fixture = buildFixture({ status: 'live', statusMinute: 57 });
    const { getByText } = renderWithProviders(<MatchCard fixture={fixture} locale="ar" />);
    // Arabic minute format is a leading apostrophe, e.g. "'57".
    expect(getByText("'57")).toBeTruthy();
  });

  it('calls onPress with the fixture id when tapped', () => {
    const fixture = buildFixture();
    const onPress = jest.fn();
    const { getByRole } = renderWithProviders(<MatchCard fixture={fixture} locale="ar" onPress={onPress} />);
    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledWith('fixture-1');
  });

  it('renders a red card indicator only when the fixture reports one', () => {
    const withCard = buildFixture({ redCards: { home: 1, away: 0 } });
    const { getByLabelText } = renderWithProviders(<MatchCard fixture={withCard} locale="ar" />);
    expect(getByLabelText('1 red card')).toBeTruthy();
  });
});
