# Football Data Provider Setup

## 1. Why an abstraction layer

The mobile app depends on `FootballDataProvider` (`src/providers/football/types.ts`), never on a
vendor's response shape. This lets the whole MVP ship and be fully testable against
`MockFootballDataProvider` before any commercial contract exists, and means swapping or adding a
provider later is a backend-only change.

```ts
interface FootballDataProvider {
  getCompetitions(): Promise<Competition[]>;
  getFixturesByDate(date: string, competitionId?: string): Promise<Fixture[]>;
  getLiveFixtures(competitionId?: string): Promise<Fixture[]>;
  getFixtureDetails(fixtureId: string): Promise<FixtureDetails>;
  getStandings(seasonId: string): Promise<StandingRow[]>;
  getTeams(competitionId?: string): Promise<Team[]>;
  getTeamDetails(teamId: string): Promise<TeamDetails>;
  getTeamFixtures(
    teamId: string,
    opts?: { pastLimit?: number; upcomingLimit?: number },
  ): Promise<{ past: Fixture[]; upcoming: Fixture[] }>;
  getLineups(fixtureId: string): Promise<Lineup[]>;
  getFixtureEvents(fixtureId: string): Promise<FixtureEvent[]>;
  getFixtureStatistics(fixtureId: string): Promise<FixtureStatistics[]>;
}
```

## 2. Current implementations

- **`MockFootballDataProvider`** (`src/providers/football/mock/`) — realistic, hand-authored
  Saudi Pro League sample data: 18 clubs, a partial fixture list spanning yesterday/today/
  tomorrow plus a finished and upcoming spread, a standings table with qualification/relegation
  metadata, sample events/lineups/statistics for the seeded live and finished fixtures. Simulates
  latency (250–600ms) so loading states are exercised honestly. This is the default and only
  active provider in this build (`EXPO_PUBLIC_DATA_MODE=mock`).
- **`RemoteFootballDataProvider`** (`src/providers/football/remote/`) — a typed placeholder that
  calls Supabase Edge Function HTTP endpoints and validates the JSON response with the same Zod
  schemas used to validate the mock data at the boundary. **Not exercised against a live backend
  in this pass** — no Supabase project or provider contract exists yet. Selecting
  `EXPO_PUBLIC_DATA_MODE=remote` without a configured `EXPO_PUBLIC_SUPABASE_URL` will fail fast
  via `src/lib/env.ts` validation rather than silently falling back.

## 3. Choosing a real vendor (not yet decided)

Two realistic candidates, both of which cover the Saudi Pro League:

|                           | API-Football (API-Sports)        | Sportmonks                                             |
| ------------------------- | -------------------------------- | ------------------------------------------------------ |
| Saudi Pro League coverage | Yes (league id varies by season) | Yes                                                    |
| Live events/lineups/stats | Yes                              | Yes                                                    |
| Pricing model             | Per-request tiers                | Per-plan, includes push-style webhooks on higher tiers |
| Webhooks                  | Limited                          | Yes, on Enterprise-ish plans                           |

Decision is deferred to whoever signs the commercial contract. The adapter interface does not
change either way — only `src/providers/football/remote/*Adapter.ts` and the corresponding Edge
Function payload mapping would need to be written for the chosen vendor.

## 4. Where the API key lives

**Nowhere in the mobile bundle.** The provider's API key is stored as a Supabase Edge Function
secret (`supabase secrets set FOOTBALL_API_KEY=...`) and is only ever read inside
`supabase/functions/*/index.ts`. The mobile app calls Supabase Edge Functions with the public
Supabase anon key (safe to ship, protected by RLS + function-level checks), which then call the
football provider server-side.

## 5. Normalization & validation

`src/providers/football/schemas.ts` defines Zod schemas for the _raw_ shape returned by a
provider (mock or remote). `src/providers/football/normalize.ts` maps validated raw records into
the provider-agnostic domain types the UI consumes. Any record that fails Zod validation is
dropped and logged (`provider_sync_logs` server-side, `console.warn` client-side in dev) — never
coerced into fabricated data. This is exercised in `__tests__/providers/normalize.test.ts`.

## 6. Switching modes locally

```bash
# .env.local
EXPO_PUBLIC_DATA_MODE=mock   # default — no backend required
# EXPO_PUBLIC_DATA_MODE=remote
# EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
# EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

## 7. Remaining blockers before "remote" mode is production-ready

- No commercial contract signed with API-Football or Sportmonks (no key exists to test against).
- No Supabase project provisioned in this environment (see `README.md`).
- Edge Functions in `supabase/functions/` are written and reviewed but **not deployed or
  integration-tested** against a live provider — do not present `remote` mode as working until
  that happens.
