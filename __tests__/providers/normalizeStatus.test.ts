import { normalizeProviderStatus } from '@/providers/football/remote/normalizeStatus';

describe('normalizeProviderStatus', () => {
  it.each([
    ['NS', 'scheduled'],
    ['TBD', 'scheduled'],
    ['1H', 'live'],
    ['2H', 'live'],
    ['ET', 'live'],
    ['HT', 'halftime'],
    ['FT', 'finished'],
    ['AET', 'finished'],
    ['PEN', 'finished'],
    ['PST', 'postponed'],
    ['CANC', 'cancelled'],
    ['ABD', 'abandoned'],
  ])('maps provider code %s to %s', (code, expected) => {
    expect(normalizeProviderStatus(code)).toBe(expected);
  });

  it('is case-insensitive', () => {
    expect(normalizeProviderStatus('ft')).toBe('finished');
  });

  it('falls back to "scheduled" for an unknown code instead of throwing', () => {
    expect(normalizeProviderStatus('SOME_UNKNOWN_CODE')).toBe('scheduled');
  });
});
