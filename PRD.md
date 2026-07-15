# Product Requirements Document — Saudi Match (ملعب السعودية)

Status: Draft for engineering use. Branding, name, and visual identity are placeholders pending
legal/marketing sign-off.

## 1. Summary

Saudi Match is an Arabic-first, iOS-first mobile app for following the Saudi Pro League: live
scores, fixtures, standings, team pages, and match notifications. It is inspired by the
_functionality_ of apps like 365Scores, FotMob, and Sofascore but uses entirely original design,
branding, copy, and code. No account is required to use core features.

## 2. Goals

- Fast, reliable live scores and match detail for the Saudi Pro League.
- Arabic-first UX with full RTL support and an optional English mode.
- Usable with zero sign-up; optional account only to sync favorites/notifications across devices.
- Architecture that is provider-independent (swap mock data for a real football API without UI
  changes) and platform-independent enough to add Android later with minimal rework.
- Ship as a real, installable Expo/EAS iOS build — not a prototype.

## 3. Non-goals (MVP)

- Betting, odds, or gambling content of any kind.
- Live video/streaming.
- Social features (comments, chat, user-generated content).
- Player-level statistics beyond what the chosen data provider exposes.
- Android release (architecture supports it; release is out of scope for MVP).
- iOS Live Activities / Dynamic Island (documented in `PHASE_2_ROADMAP.md`, not built in MVP).

## 4. Primary users

- Saudi Pro League fans who want fast live scores in Arabic, in Riyadh local time.
- Fans of a specific Saudi club who want a personalized feed and match notifications.
- Casual browsers who want to check today's fixtures/standings without creating an account.

## 5. MVP scope

See the main task brief for full detail. In short: 5-tab navigation (الرئيسية، المباريات، الترتيب،
المفضلة، المزيد), live/upcoming/completed fixtures, match detail with summary/timeline/lineups/
statistics/table-context, league standings with configurable qualification/relegation zones, team
pages, guest + optional-account favorites, per-team notification preferences, and settings
(language, theme, notifications, legal, account deletion).

## 6. Data source strategy

- MVP ships against `MockFootballDataProvider` — realistic, hand-authored Saudi Pro League sample
  data (teams, fixtures, standings, events, lineups) — so the app is fully usable before any paid
  API contract exists.
- A production adapter interface (`RemoteFootballDataProvider`) is scaffolded to call **Supabase
  Edge Functions**, which in turn call a real provider (API-Football or Sportmonks). No provider
  API key ever ships inside the mobile bundle.
- Both implementations satisfy the same `FootballDataProvider` TypeScript interface, so the UI
  layer never branches on data source.

## 7. Success criteria for this engineering pass

- `npm run typecheck`, `npm run lint`, and `npm test` pass with zero errors.
- All primary screens are navigable end-to-end using mock data, in Arabic RTL and English LTR.
- Supabase schema + RLS policies + Edge Function scaffolds exist and are documented, even though
  no live Supabase project is provisioned in this environment.
- Every unresolved item (real API contract, Apple Developer account, Supabase project, app icons,
  legal review) is listed explicitly as a blocker in `README.md`.

## 8. Key risks

- **IP/trademark risk**: club badges, the league's official marks, and player photos are not
  licensed for this build. All such assets are placeholders (initials-based badges, no crests).
  See `PRIVACY_AND_LICENSING_CHECKLIST.md`.
- **Provider contract risk**: real fixture/lineup/statistics payload shapes vary by vendor. The
  Zod-validated normalization layer exists precisely to absorb this without UI rewrites, but the
  adapter itself is a placeholder until a vendor is contracted.
- **Notification correctness**: without a live provider, "goal" / "red card" notifications cannot
  be tested against real events in this pass; the Edge Function includes idempotency (event-id
  dedupe) but end-to-end delivery is unverified.
