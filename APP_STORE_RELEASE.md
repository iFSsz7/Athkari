# App Store Release Guide — Saudi Match

This build has **not** been submitted to or accepted by Apple. This document prepares the project
for testing and submission; it does not claim any review outcome.

## 1. What's already configured

- `app.json` — bundle identifier placeholder `com.saudimatch.app`, deep-link scheme `saudimatch`,
  universal-link placeholder domain `app.saudimatch.example`, notification/splash/Apple-Sign-In
  plugins, generated placeholder icon/splash assets (`assets/images/`), and per-locale
  `CFBundleDisplayName` overrides (`src/i18n/locales/expo-plist-{ar,en}.json`).
- `eas.json` — `development` / `preview` / `production` build profiles, and a `submit.production.ios`
  block with placeholder Apple credentials to fill in.
- `.env.example` — every client env var the app reads, validated by `src/lib/env.ts`.

## 2. Blockers that require external accounts/credentials (cannot be completed in this environment)

1. **Apple Developer Program membership** — needed for a real bundle identifier, provisioning
   profiles, push notification key/certificate (for Expo Notifications), and Sign in with Apple
   capability.
2. **Expo/EAS account** — needed to run `eas build`/`eas submit` (see README for account creation).
3. **App Store Connect app record** — create the app, get its `ascAppId`, fill into `eas.json`.
4. **Supabase project** — needed before `EXPO_PUBLIC_DATA_MODE=remote` is usable; see README/DATABASE.md.
5. **Football data provider contract** — API-Football or Sportmonks; see `DATA_PROVIDER_SETUP.md`.
6. **Final app name/icon/branding** — "ملعب السعودية" / "Saudi Match" are explicitly temporary
   names per the product brief; the generated icon is a placeholder mark (see
   `PRIVACY_AND_LICENSING_CHECKLIST.md`).

## 3. Real bundle identifier & app.json before first build

```bash
# Replace the placeholders once you have real values:
#   ios.bundleIdentifier, android.package  -> your registered identifier (e.g. com.yourcompany.saudimatch)
#   name / slug                             -> final app name
#   scheme                                  -> keep unique to avoid deep-link collisions with other installed apps
```

## 4. EAS Build

```bash
npm install -g eas-cli   # or: npx eas-cli <command>
eas login
eas build:configure      # links this project to your Expo account, sets EAS project id in app.json "extra.eas.projectId"

# Development client (installable on a physical device, hot-reloadable):
eas build --profile development --platform ios

# TestFlight-ready internal build:
eas build --profile preview --platform ios

# Store submission build:
eas build --profile production --platform ios
```

`eas build:configure` is the step that writes `extra.eas.projectId` into `app.json` — this repo
does not fabricate a project id, since a real one only exists once you've run this against your
own Expo account.

## 5. TestFlight

```bash
eas submit --profile production --platform ios
```

Fill in `eas.json`'s `submit.production.ios` block first:

- `appleId`: the Apple ID email used for App Store Connect.
- `ascAppId`: the App Store Connect app's numeric ID (visible in App Store Connect once the app
  record is created).
- `appleTeamId`: your Apple Developer Team ID.

## 6. App Store Connect metadata draft

### App name

- Arabic: ملعب السعودية
- English: Saudi Match
  _(placeholders — finalize per §2.6 before submission)_

### Subtitle

- Arabic: نتائج دوري روشن السعودي مباشرة
- English: Live Saudi Pro League scores

### Description (draft, Arabic)

تابع مباريات دوري روشن السعودي لحظة بلحظة: نتائج مباشرة، مواعيد المباريات، جدول الترتيب، وتفاصيل
كل مباراة. أضف فريقك المفضل لتصلك إشعارات الأهداف والبطاقات الحمراء ومواعيد المباريات. يمكنك
استخدام التطبيق دون تسجيل الدخول.

### Description (draft, English)

Follow the Saudi Pro League live: real-time scores, fixtures, standings, and full match detail.
Add your favorite team to get notified about goals, red cards, and kickoff times. No account
required to use the app.

### Keywords (draft)

- Arabic: دوري روشن, الهلال, النصر, الاتحاد, كرة قدم سعودية, نتائج مباشرة
- English: saudi pro league, roshn league, football scores, live scores, saudi football

### Category

Sports

### Age rating

No objectionable content anticipated (no betting/gambling, no user-generated content, no explicit
content) — complete Apple's actual questionnaire at submission time.

## 7. Screenshot plan

Capture on an iPhone 15 Pro Max simulator/device (6.7") and an iPhone SE (or similar 5.5"/4.7" if
still required by Apple's size matrix) in **both** Arabic (RTL) and English:

1. Home screen — live match + today's fixtures + top-4 standings visible.
2. Matches screen — date strip + a live match card.
3. Match details — Summary tab with a goal event visible.
4. Standings screen — full table with qualification/relegation color coding visible.
5. Favorites screen — at least one favorite team with upcoming/recent match cards.

## 8. App Review notes draft

> Saudi Match is a football information app for the Saudi Pro League (fixtures, live scores,
> standings, team info). It does not include betting, gambling, or wagering features of any kind.
> The app is fully usable without creating an account — optional sign-in (Sign in with Apple or
> email link) only syncs favorite teams and notification preferences across devices. This build
> ships in "mock data" mode by default (see EXPO_PUBLIC_DATA_MODE in the repo's .env.example);
> reviewers will see realistic sample Saudi Pro League data rather than live results unless a
> production API key/backend has been configured.

## 9. Test account instructions

Authentication is optional and gates nothing football-related. For reviewers who want to test the
sign-in flow:

- **Sign in with Apple**: use any Apple ID in the sandbox/review environment — no app-specific
  account is needed.
- **Email magic link**: requires a live Supabase project with email auth enabled (not provisioned
  in this build) — if `EXPO_PUBLIC_DATA_MODE=mock`/no Supabase project is configured, the sign-in
  screen shows a clear "not configured" message instead of a broken form (see
  `src/app/(tabs)/more/sign-in.tsx`).

## 10. Privacy data-collection checklist

See `PRIVACY_AND_LICENSING_CHECKLIST.md` §5 for the full data-collection table to transcribe into
App Store Connect's App Privacy questionnaire.

## 11. Privacy manifest

iOS 17+ requires a `PrivacyInfo.xcprivacy` manifest for apps using certain "required reason" APIs
and for third-party SDKs that access them. **Not yet generated in this build** — `expo-notifications`,
`expo-secure-store`, and `@react-native-async-storage/async-storage` each may require declared
reasons depending on the exact APIs they touch. Action before submission: run
`npx expo prebuild` (or an EAS Build) and consult each dependency's own privacy manifest (most
modern Expo SDK modules ship their own `PrivacyInfo.xcprivacy` that EAS Build aggregates
automatically) — verify the aggregated manifest with Xcode's privacy report before submitting.
