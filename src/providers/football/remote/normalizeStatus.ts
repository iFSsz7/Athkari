import type { FixtureStatus } from '@/providers/football/types';

/**
 * Maps common third-party football-API short status codes (API-Football / Sportmonks style) to
 * our canonical FixtureStatus. Used by the remote adapter so a vendor-specific code never leaks
 * into the UI layer. Unknown codes fall back to 'scheduled' rather than throwing, since a
 * transient unmapped code should never crash a fixture list — it's logged in dev instead.
 */
const STATUS_CODE_MAP: Record<string, FixtureStatus> = {
  // Not started
  NS: 'scheduled',
  TBD: 'scheduled',
  // Live
  '1H': 'live',
  '2H': 'live',
  ET: 'live',
  P: 'live',
  LIVE: 'live',
  // Half-time
  HT: 'halftime',
  BT: 'halftime', // break time (extra time)
  // Finished
  FT: 'finished',
  AET: 'finished',
  PEN: 'finished',
  // Postponed / cancelled / abandoned
  PST: 'postponed',
  CANC: 'cancelled',
  ABD: 'abandoned',
  AWD: 'finished', // awarded result
  WO: 'finished', // walkover
  SUSP: 'abandoned',
  INT: 'abandoned',
};

export function normalizeProviderStatus(code: string): FixtureStatus {
  const normalized = STATUS_CODE_MAP[code.toUpperCase()];
  if (!normalized) {
    if (__DEV__) {
      console.warn(`[football-provider] unknown status code "${code}", defaulting to "scheduled"`);
    }
    return 'scheduled';
  }
  return normalized;
}
