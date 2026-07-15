# Architecture — Saudi Match

## 1. High-level shape

```
┌─────────────────────────────┐
│   Expo / React Native app   │  iOS first, Android-ready
│   (expo-router, TS strict)  │
└───────────────┬─────────────┘
                │  TanStack Query (cache, retry, refetch intervals)
                ▼
┌─────────────────────────────┐
│  FootballDataProvider (TS   │  UI depends only on this interface,
│  interface, provider-       │  never on a vendor's payload shape.
│  agnostic domain types)     │
└───────────────┬─────────────┘
      ┌─────────┴─────────┐
      ▼                   ▼
┌───────────┐    ┌─────────────────────┐
│  Mock      │    │  Remote adapter      │  calls Supabase Edge Functions
│  provider  │    │  (API-Football /     │  (never a provider key on-device)
│  (MVP)     │    │  Sportmonks, TBD)     │
└───────────┘    └──────────┬──────────┘
                             ▼
                  ┌─────────────────────┐
                  │ Supabase             │
                  │ - Postgres (cache)   │
                  │ - Edge Functions     │
                  │ - Auth               │
                  │ - RLS                │
                  └──────────┬──────────┘
                             ▼
                  ┌─────────────────────┐
                  │ Real football data   │
                  │ provider (paid API)  │
                  └─────────────────────┘
```

The mobile app never talks to the football data vendor directly. It talks to
`FootballDataProvider`, whose mock implementation is used until a Supabase project + provider
contract exist, and whose remote implementation calls Supabase Edge Functions over HTTPS.

## 2. Folder structure

```
Athkari/
├── app.json                     Expo config (name/scheme/plugins placeholders)
├── eas.json                     EAS Build/Submit profiles
├── .env.example                 Documented client env vars (validated by src/lib/env.ts)
├── src/
│   ├── app/                     expo-router routes (file-based navigation)
│   │   ├── _layout.tsx          Root providers: QueryClient, Theme, i18n, Auth bootstrap
│   │   ├── index.tsx            Splash / init gate → redirects into (tabs)
│   │   ├── (tabs)/               Bottom tab group
│   │   │   ├── _layout.tsx
│   │   │   ├── home.tsx
│   │   │   ├── matches.tsx
│   │   │   ├── standings.tsx
│   │   │   ├── favorites.tsx
│   │   │   └── more/
│   │   │       ├── index.tsx           More menu
│   │   │       ├── settings.tsx
│   │   │       ├── notifications.tsx
│   │   │       ├── privacy.tsx
│   │   │       ├── terms.tsx
│   │   │       └── sign-in.tsx
│   │   ├── match/[id].tsx        Match details (tabbed sections)
│   │   └── team/[id].tsx         Team details
│   ├── components/               Reusable design-system components (see below)
│   ├── theme/                    Design tokens + ThemeProvider (light/dark)
│   ├── i18n/                     ar/en resources + RTL helpers
│   ├── lib/                      env validation, supabase client, date/tz utils, storage, queryClient
│   ├── providers/football/       FootballDataProvider interface, Zod schemas, mock + remote adapters
│   ├── stores/                   Zustand: favorites, settings, auth-mirror
│   └── hooks/                    TanStack Query hooks built on the provider interface
├── supabase/
│   ├── migrations/               SQL migrations (schema + RLS)
│   └── functions/                Edge Functions (Deno) — sync jobs, notifications, webhooks
├── __tests__/                    Jest + React Native Testing Library tests
└── *.md                          Project documentation (this file and siblings)
```

## 3. State management split

- **Server state** (fixtures, standings, team data): TanStack Query only. Query keys are derived
  from the provider method + params (e.g. `['fixtures', 'by-date', '2026-07-15']`). Refetch
  intervals differ by data volatility (see §5).
- **Local/client state**: Zustand, persisted selectively:
  - `useFavoritesStore` — guest favorite team IDs, persisted to AsyncStorage (non-sensitive).
  - `useSettingsStore` — language, theme mode, digit style, notification toggles mirror,
    persisted to AsyncStorage.
  - `useAuthStore` — thin mirror of Supabase auth session state for UI gating; the session token
    itself lives in SecureStore via the Supabase client's storage adapter, never in Zustand/AsyncStorage.

## 4. Provider abstraction (`src/providers/football`)

`FootballDataProvider` is a TypeScript interface with methods: `getCompetitions`,
`getFixturesByDate`, `getLiveFixtures`, `getFixtureDetails`, `getStandings`, `getTeams`,
`getTeamDetails`, `getTeamFixtures`, `getLineups`, `getFixtureEvents`, `getFixtureStatistics`.

- **Normalized domain types** (`Fixture`, `Team`, `Standing`, `FixtureEvent`, …) are provider-
  agnostic and defined once in `types.ts`.
- **Zod schemas** (`schemas.ts`) validate _raw_ provider payloads (mock or remote) before they are
  mapped into domain types. Anything that fails validation is dropped/logged, never silently
  coerced into fake data.
- `MockFootballDataProvider` returns realistic, internally-consistent Saudi Pro League sample data
  (see `providers/football/mock/data/*`) with artificial network latency to exercise loading
  states.
- `RemoteFootballDataProvider` is a placeholder that calls Supabase Edge Function endpoints
  (`/functions/v1/live-fixtures`, etc.) with the anon key; it contains no provider secret.
- `getFootballDataProvider()` picks mock vs remote based on `EXPO_PUBLIC_DATA_MODE` (`mock` |
  `remote`), defaulting to `mock` so the app always runs without credentials.

## 5. Live-data refresh strategy

| Data                         | Condition              | Interval                                     |
| ---------------------------- | ---------------------- | -------------------------------------------- |
| Live fixtures list           | Live matches exist     | 20s foreground, paused in background         |
| Match details                | Fixture status is live | 15s foreground, paused in background         |
| Today/upcoming fixtures      | Always                 | 5 min                                        |
| Standings                    | Always                 | 10 min, or invalidated on fixture completion |
| Team details / team fixtures | Always                 | 30 min (long cache)                          |

Polling uses TanStack Query's `refetchInterval` as a function of the latest data (e.g. `0` /
`false` when no fixture is live) and `refetchIntervalInBackground: false`. `AppState` transitions
pause active queries; `NetInfo` gates network calls and surfaces `OfflineBanner`. The app never
fabricates "live" ticking (e.g. fake minute increments) — the displayed minute/score only changes
when the provider layer returns new data.

## 6. Backend (Supabase)

- **Postgres** stores a normalized cache of competitions/seasons/teams/venues/fixtures/events/
  statistics/standings/players/lineups, refreshed by Edge Functions on a schedule, plus
  user-owned tables (profiles, favorites, notification preferences, devices, push tokens).
- **RLS**: user-owned tables are readable/writable only by `auth.uid()`; reference/cache tables
  (teams, fixtures, standings, …) are public-read, service-role-write only.
- **Edge Functions** (Deno, `supabase/functions/*`) hold the only code that ever sees the football
  data provider's API key (via Supabase secrets), plus the notification pipeline.

See `DATABASE.md` and `DATA_PROVIDER_SETUP.md` for details.

## 7. Notifications

Expo Notifications on-device; Supabase Edge Function `send-notifications` on the backend. Event
dedupe uses a `notification_events` uniqueness constraint (`fixture_id + event_type + event_ref`)
so a given goal/card is never pushed twice even if a sync job re-runs. See `NOTIFICATIONS.md`.

## 8. Cross-platform posture

No iOS-only APIs are used outside of clearly isolated modules (`expo-apple-authentication`, the
Phase-2 ActivityKit doc). Styling uses React Native `StyleSheet` + theme tokens, not iOS-specific
primitives, so an Android build mainly needs: adaptive icon assets, Android notification channel
setup (already provider-agnostic in `expo-notifications`), and a Google Sign-In option alongside
Sign in with Apple.
