# Implementation Plan & Requirements Checklist

This tracks what was executed in this engineering pass, phase by phase, against the original
brief. "Done" means implemented and verified by `npm run typecheck && npm run lint && npm test`
(all currently pass — see README §6). "Scaffolded" means real, reviewed code exists but has not
been exercised against a live external system (Supabase project, football data provider, Apple
Developer account) because none exists in this environment.

## Phase 1 — Architecture and setup ✅ Done

- [x] Architecture documented (`ARCHITECTURE.md`).
- [x] Expo + TypeScript (strict) project initialized (`create-expo-app`, SDK 57, expo-router).
- [x] Routing (`src/app/`), theming (`src/theme/`), localization (`src/i18n/`), ESLint (flat
      config + `eslint-config-expo` + Prettier), Jest (`jest-expo` preset), and RNTL configured.
- [x] Final file tree documented (`ARCHITECTURE.md` §2).

## Phase 2 — Mock-data MVP ✅ Done

- [x] All core screens built against `MockFootballDataProvider`: Splash/init, Home, Matches,
      Standings, Favorites, Match details (Summary/Timeline/Lineups/Statistics/Table), Team
      details, More/Settings, Notification preferences, legal pages, Sign-in.
- [x] Bottom tab navigation (الرئيسية، المباريات، الترتيب، المفضلة، المزيد) + RTL support
      (`I18nManager` wiring in `src/i18n/index.ts`).
- [x] Favorites (guest, local) and settings (language/appearance/digit style) implemented locally
      with Zustand + AsyncStorage persistence.
- [x] App is fully usable end-to-end with zero backend configured.

## Phase 3 — Supabase 🟡 Scaffolded, not deployed

- [x] Migrations written: `supabase/migrations/0001`–`0007` (17 tables, RLS on every table, shared
      `updated_at` trigger, auto-create-profile trigger).
- [x] RLS policy design reviewed against the access model in `DATABASE.md` §3.
- [ ] **Not applied to a live database** — no Supabase project exists in this environment. Apply
      via `supabase db push` per README §5.
- [x] Auth wiring built client-side (`src/lib/supabase.ts`, `src/hooks/useAuthBootstrap.ts`,
      Sign in with Apple + email magic link screens) — untested against a real project.
- [x] Guest-to-user favorites merge implemented (`src/lib/favoritesSync.ts`,
      `mergeFavoriteTeamIds` unit-tested) — untested end-to-end against a real project.

## Phase 4 — Football data provider ✅ Interface + mock done, 🟡 remote scaffolded

- [x] `FootballDataProvider` interface (`src/providers/football/types.ts`) — every method from
      the brief plus the domain types the UI consumes.
- [x] Zod schemas (`schemas.ts`) validating raw provider payloads, and a normalization layer
      (`normalize.ts`) mapping raw → domain, with invalid records dropped (never faked) —
      unit-tested (`__tests__/providers/normalize.test.ts`).
- [x] `MockFootballDataProvider` — realistic, procedurally-generated Saudi Pro League data: 18 real
      club names/cities, a 6-round schedule spanning yesterday/today/tomorrow/±2 weeks, fictional
      squads, deterministic (seeded) events/statistics/lineups, standings computed from actual
      generated results.
- [x] `RemoteFootballDataProvider` placeholder — calls Supabase Edge Functions, validates with the
      same schemas, never holds a provider secret.
- [ ] **No real vendor contracted** (API-Football vs Sportmonks undecided) — `fetch*FromProvider`
      functions in the sync Edge Functions are documented `TODO`s, not implementations.

## Phase 5 — Notifications 🟡 Client done, backend scaffolded

- [x] Expo Notifications permission flow (contextual prompt, settings deep-link on denial).
- [x] Push token registration (`usePushTokenRegistration`) calling `register-push-token`.
- [x] Global + per-team notification preferences with resolution logic, unit-tested.
- [x] Deep-link routing from a notification tap into match/team screens, with strict payload
      validation (`src/lib/notificationDeepLink.ts`).
- [x] Dev-only test-notification function (`src/lib/devNotifications.ts`).
- [x] Backend: `register-push-token` and `send-notifications` Edge Functions, with event dedupe
      via the `notification_events` unique constraint.
- [ ] **Not exercised end-to-end** — no live Supabase project, so token registration → dedupe →
      Expo push → device delivery has not been run against real infrastructure.
- [ ] Guest (anonymous) push targeting is out of scope for this pass — documented in
      `NOTIFICATIONS.md` §3.

## Phase 6 — Quality and release ✅ Checks pass, 🟡 release pending accounts

- [x] `npm run typecheck` — 0 errors.
- [x] `npm run lint` — 0 errors (2 harmless warnings from an i18next/ESLint interaction).
- [x] `npm test` — 65 tests / 10 suites, 0 failures, covering: date/timezone formatting, Arabic
      localization + RTL digit formatting, match-status normalization, standings sorting,
      provider-response normalization, favorites storage, guest-to-user merge, notification
      preference resolution, MatchCard rendering, and offline/error states.
- [x] `eas.json` + `app.json` prepared (build profiles, bundle id placeholder, plugins, per-locale
      display name).
- [ ] **No EAS build has been run** — requires an Expo account (see README §3, §7).
- [ ] **Nothing has been submitted to TestFlight or the App Store** — requires an Apple Developer
      account (see `APP_STORE_RELEASE.md` §2).

## Full blocker list (all require external credentials/accounts)

See README.md "Known blockers" for the authoritative, deduplicated list.
