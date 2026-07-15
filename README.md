# ركلة البداية (KickOFF)

An Arabic-first, iPhone-first mobile app for following the Saudi Pro League — live scores,
fixtures, standings, team pages, and favorite-team notifications. "ركلة البداية" (Arabic) /
"KickOFF" (English) is the app's name; see `PRIVACY_AND_LICENSING_CHECKLIST.md` for outstanding
trademark-clearance and licensing items.

This README is written for someone setting up the project for the first time, including people
who don't already have Node.js, Expo, or Supabase installed.

## What you get out of the box

The app runs immediately against a realistic **mock** Saudi Pro League dataset — no API key, no
Supabase project, and no payment required to try it. See `DATA_PROVIDER_SETUP.md` for how to
later connect a real football data provider through Supabase.

Read `PRD.md` and `ARCHITECTURE.md` first if you want the "why", not just the "how".

---

## 1. Install the required tools

You only need to do this once per machine.

1. **Install Node.js** (LTS, currently 20 or 22). Download from https://nodejs.org, or on macOS
   with Homebrew: `brew install node`. Verify with:
   ```bash
   node -v
   npm -v
   ```
2. **Install the Expo Go app** on your iPhone from the App Store (search "Expo Go") — this lets
   you run the app during development without building a native binary.
3. **(Optional, for a "development build" instead of Expo Go)** Install Xcode from the Mac App
   Store if you're on a Mac and want to build/run on the iOS Simulator or a device with native
   modules Expo Go doesn't include.

## 2. Get the project and install dependencies

```bash
git clone <this-repo-url>
cd Athkari
npm install
```

## 3. Create an Expo account (needed for EAS builds later, optional for local development)

1. Go to https://expo.dev and sign up (free).
2. From the project folder, log in the CLI:
   ```bash
   npx expo login
   ```
   You can skip this step entirely if you only want to run the app locally with `npm start` — it's
   only required for `eas build`/`eas submit` (see `APP_STORE_RELEASE.md`).

## 4. Run the app locally (mock data — no backend needed)

```bash
npm start
```

This opens the Expo dev server. Scan the QR code with your iPhone's camera (it'll offer to open
Expo Go) or press `i` in the terminal to open the iOS Simulator if you have Xcode installed.

The app defaults to `EXPO_PUBLIC_DATA_MODE=mock` (see `.env.example`), so every screen works
immediately with realistic sample Saudi Pro League data — no further setup required for this step.

## 5. (Optional) Create a Supabase project, for accounts/favorites-sync/notifications

Skip this section entirely if you only want to explore the app with mock data.

1. Go to https://supabase.com, sign up, and create a new project (choose any region; note your
   database password somewhere safe).
2. Install the Supabase CLI:
   ```bash
   npm install -g supabase
   ```
3. Log in and link this repo to your project:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>   # find this in your Supabase project's URL/settings
   ```
4. **Apply the database migrations** (creates every table in `DATABASE.md`, with RLS enabled):
   ```bash
   supabase db push
   ```
5. **Configure environment variables**: copy `.env.example` to `.env.local` and fill in:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   EXPO_PUBLIC_DATA_MODE=remote
   EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key, from Supabase project Settings -> API>
   ```
6. **Set Edge Function secrets** (server-side only — never in `.env.local`, which only holds
   client-safe values):
   ```bash
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<service role key, from Settings -> API>
   # Once you've contracted a football data provider (see DATA_PROVIDER_SETUP.md):
   # supabase secrets set FOOTBALL_API_KEY=<your provider's API key>
   ```
7. **Deploy the Edge Functions**:
   ```bash
   supabase functions deploy health
   supabase functions deploy live-fixtures
   supabase functions deploy fixture-details
   supabase functions deploy standings
   supabase functions deploy teams
   supabase functions deploy team-details
   supabase functions deploy team-fixtures
   supabase functions deploy lineups
   supabase functions deploy fixture-events
   supabase functions deploy fixture-statistics
   supabase functions deploy get-competitions
   supabase functions deploy register-push-token
   supabase functions deploy send-notifications
   supabase functions deploy fixtures-sync
   supabase functions deploy standings-sync
   supabase functions deploy fixture-details-sync
   ```

**Important**: even with a Supabase project connected, `fixtures-sync` / `standings-sync` /
`fixture-details-sync` won't return real data until you've contracted a football data provider and
filled in the `TODO`s in those functions — see `DATA_PROVIDER_SETUP.md`. Until then, the reference
tables they'd populate stay empty, and `remote` mode will correctly show empty states rather than
fabricated data.

## 6. Running tests, linting, and type checking

```bash
npm run typecheck    # TypeScript strict-mode check
npm run lint          # ESLint
npm test              # Jest + React Native Testing Library
npm run format:check  # Prettier check (npm run format to auto-fix)
```

All four currently pass with zero errors on a clean checkout (see the checklist at the bottom of
this README for exactly what has and hasn't been verified).

## 7. Creating an EAS development build (native modules Expo Go can't run)

```bash
eas build:configure           # one-time, links this repo to your Expo account's project
eas build --profile development --platform ios
```

Install the resulting build on your device (EAS gives you a QR code / link), then run:

```bash
npx expo start --dev-client
```

## 8. Creating a TestFlight build and submitting

See `APP_STORE_RELEASE.md` for the full walkthrough, including the Apple Developer account
prerequisites, `eas.json` submission config, and metadata draft. In short:

```bash
eas build --profile preview --platform ios     # or "production"
eas submit --profile production --platform ios
```

---

## Project structure

See `ARCHITECTURE.md` §2 for the full annotated file tree.

## Documentation index

| Doc                                  | Contents                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------- |
| `PRD.md`                             | Product requirements, scope, success criteria                             |
| `ARCHITECTURE.md`                    | System architecture, folder structure, state management, refresh strategy |
| `DATABASE.md`                        | Supabase schema, RLS policy summary, migration list                       |
| `DATA_PROVIDER_SETUP.md`             | Football data provider abstraction, mock vs remote, vendor options        |
| `NOTIFICATIONS.md`                   | Push notification client + backend flow, what's implemented vs not        |
| `APP_STORE_RELEASE.md`               | EAS Build/Submit walkthrough, App Store metadata draft, blockers          |
| `PRIVACY_AND_LICENSING_CHECKLIST.md` | What's licensed/placeholder, data collection summary                      |
| `PHASE_2_ROADMAP.md`                 | iOS Live Activities technical design (not built), other post-MVP items    |
| `.env.example`                       | Every client env var, documented                                          |

## Known blockers (require credentials/accounts this environment doesn't have)

- No Supabase project is provisioned — migrations and Edge Functions are written but not deployed
  or integration-tested against a live database.
- No football data provider (API-Football/Sportmonks) is contracted — `remote` mode's sync jobs
  have documented `TODO`s where the real vendor call goes.
- No Apple Developer / Expo account actions have been taken (no EAS build has been run, no
  TestFlight build exists, nothing has been submitted to or accepted by Apple).
- Server-side account deletion (calling the Supabase Admin API to actually delete a user) is not
  yet implemented — see `PRIVACY_AND_LICENSING_CHECKLIST.md` §4.
- Guest push-notification targeting is not implemented — see `NOTIFICATIONS.md` §3.
- Final app name, icon, and brand identity are placeholders pending a naming/trademark decision.
- Privacy Policy and Terms of Use are drafts explicitly marked "pending legal review" in-app.

## What has been verified in this environment

- `npm run typecheck`, `npm run lint`, and `npm test` (65 tests across 10 suites) all pass on a
  clean `npm install`.
- Every primary screen (Home, Matches, Standings, Favorites, Team details, Match details, More,
  Notifications, legal pages, sign-in) is implemented against the mock data provider and is
  reachable via the bottom tab navigation and screen-to-screen navigation.
- Supabase SQL migrations were reviewed for syntax and FK/RLS correctness but **not applied** to a
  live database in this pass (no Supabase project exists here).
- Edge Functions were reviewed for syntax/logic but **not deployed or invoked** against a live
  Supabase project in this pass.
