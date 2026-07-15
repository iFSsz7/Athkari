# Privacy & Licensing Checklist

This document tracks what this build deliberately avoids using, what is a placeholder, and what
must be resolved by a human (legal review, licensing negotiation, or a design/asset decision)
before any public release. **Nothing in this repository should be treated as legal advice or a
final legal document.**

## 1. What this build does NOT include (by design)

- [x] No official Saudi Pro League logo, wordmark, or league branding anywhere in the app.
- [x] No club crest/badge artwork. `teams.badge_url` is `null` for every mock team; `TeamBadge`
      (`src/components/TeamBadge.tsx`) renders an original, deterministically-colored initials
      placeholder whenever no badge URL is set.
- [x] No player photos. `players.photo_url` is `null` in all mock data; the UI never renders a
      broken-image fallback that could look like an attempt at a real photo.
- [x] No real player names. `src/providers/football/mock/generateSquad.ts` generates fictional
      placeholder names from generic name pools (`src/providers/football/mock/data/nameParts.ts`)
      — explicitly not sourced from any real roster.
- [x] No betting, gambling, wagering, or odds features anywhere in the MVP scope.
- [x] No scraped content. All mock data is procedurally generated or hand-authored factual text
      (club names, city names, stadium names) — nothing was scraped from any website.
- [x] No copied layouts, copy, or visual design from 365Scores, FotMob, Sofascore, or any other
      existing sports app. The design system (`src/theme/tokens.ts`) uses an original palette.

## 2. What IS included, and is safe as-is

- **Club names as plain text** (e.g. "Al-Hilal", "الهلال"): used as factual sports information,
  the same way any news or reference site would name a public sports team. This is standard
  nominative use, not a trademark/logo reproduction.
- **Stadium and city names as plain text**: same reasoning as club names.
- **App name placeholders**: "ملعب السعودية" / "Saudi Match" — explicitly called out by the
  original brief as temporary; see §4.

## 3. Items requiring a decision or license before public release

| Item                                   | Status                                      | Action needed                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App name & visual brand identity       | Placeholder                                 | Finalize a cleared, original name/logo before App Store submission; run a trademark clearance search.                                                                                          |
| Club badges                            | Not licensed                                | Either commission original placeholder badge art that avoids confusion with real crests, or license official badge assets from the league/clubs/a data provider that bundles licensed imagery. |
| Player photos                          | Not included                                | Only add if licensed via the chosen football data provider's photo package, or omit permanently.                                                                                               |
| Football data provider contract        | Not signed                                  | API-Football or Sportmonks (or another vendor) must be contracted; review their terms for redistribution rights, attribution requirements, and rate limits — see `DATA_PROVIDER_SETUP.md`.     |
| Data provider attribution              | Placeholder                                 | `settings.dataProvider` currently shows the app's own name; once a vendor is contracted, display their required attribution string per their terms.                                            |
| Privacy Policy (`PrivacyPolicyScreen`) | Draft, marked "pending legal review" in-app | Replace with counsel-reviewed final text before submission; update data-collection claims to match the actual production data flows.                                                           |
| Terms of Use (`TermsOfUseScreen`)      | Draft, marked "pending legal review" in-app | Same as above.                                                                                                                                                                                 |
| Apple/Google developer accounts        | Not provisioned in this environment         | Required for TestFlight/App Store Connect — see `APP_STORE_RELEASE.md`.                                                                                                                        |
| Supabase project                       | Not provisioned in this environment         | Required to run migrations and deploy Edge Functions — see `README.md`.                                                                                                                        |

## 4. Account deletion & data rights

- Account deletion is surfaced in `src/app/(tabs)/more/index.tsx` (Settings → Delete account) with
  a confirmation dialog. The actual server-side deletion (removing `profiles`, cascading to
  `user_favorite_teams` and `user_notification_preferences` via `on delete cascade`, and revoking
  the `auth.users` row) requires an Edge Function using the Supabase Admin API
  (`supabase.auth.admin.deleteUser`) — **not yet implemented**, tracked as a blocker in
  `README.md`. The UI intentionally does not claim success today; wire this up before enabling
  real accounts in production.
- Guest usage collects no personal data beyond an anonymous, locally-generated device identifier
  used solely for push-notification targeting (see `NOTIFICATIONS.md` §1, step 2).

## 5. Data-collection summary (for App Store privacy labels)

| Data type                            | Collected?                                            | Linked to identity? | Purpose           |
| ------------------------------------ | ----------------------------------------------------- | ------------------- | ----------------- |
| Favorite team selections             | Yes (local by default; server-side only if signed in) | Only if signed in   | App functionality |
| Push token + device identifier       | Yes                                                   | Only if signed in   | Notifications     |
| Email address                        | Only if the user signs in                             | Yes                 | Authentication    |
| Precise/coarse location              | No                                                    | —                   | —                 |
| Contacts, photos, camera, microphone | No                                                    | —                   | —                 |
| Advertising identifier               | No                                                    | —                   | —                 |
| Usage analytics                      | Not implemented in this build                         | —                   | —                 |

This table is a starting draft for Apple's App Privacy questionnaire and Google Play's Data
Safety form — verify it against the actual production configuration (especially once analytics or
a specific data provider are added) before submitting.
