# Phase 2 Roadmap

Non-blocking follow-ups after the MVP described in `PRD.md`. The main item — iOS Live Activities —
is a technical design only; nothing here has been implemented in this pass.

## 1. iOS Live Activities & Dynamic Island (design only, not built)

### 1.1 Goal

Show a live-updating score card on the Lock Screen and in the Dynamic Island for a match the user
is actively following, without requiring the app to be open.

### 1.2 Why it's out of MVP scope

- Requires a native iOS Widget Extension target (`ActivityKit` + `WidgetKit`), which cannot be
  authored through the managed Expo workflow alone — it needs either:
  - an Expo Config Plugin that injects a native target during `expo prebuild` / EAS Build, or
  - a bare/`ios` directory checked into the repo (breaking the "managed workflow" simplicity the
    rest of this MVP relies on).
- Needs a companion push mechanism (`ActivityKit` push updates via APNs) to update the Live
  Activity when the app is backgrounded/killed — this is a second, iOS-specific notification
  pipeline distinct from the Expo Notifications flow already built.
- Meaningfully increases App Store review complexity and testing surface for a feature that
  doesn't block core usability.

### 1.3 Proposed architecture once built

```
┌────────────────────────┐
│ Match Details screen    │  "Follow live" button (only shown while fixture.status is live)
└───────────┬─────────────┘
            │ starts an Activity via a native module bridge
            ▼
┌────────────────────────┐
│ ActivityKit (native)    │  ScoreActivityAttributes { fixtureId, homeTeamId, awayTeamId, ... }
│ Widget Extension target │  ContentState { homeScore, awayScore, minute, status }
└───────────┬─────────────┘
            │ updated by:
            ├─ foreground: same TanStack Query poll already driving useFixtureDetails
            └─ background: ActivityKit push-to-update, triggered server-side by
               fixture-details-sync (supabase/functions/fixture-details-sync/index.ts) the
               moment it detects a new event for a fixture with an active Live Activity.
```

### 1.4 New pieces required (not built)

- **Native module / config plugin** exposing `startActivity`, `updateActivity`, `endActivity` to
  JS, backed by a small Swift `ActivityKit` implementation. A community package
  (e.g. `expo-live-activity` or similar) may cover this without hand-rolling native code — evaluate
  before building one from scratch.
- **`live_activity_tokens` table** (new migration): `fixture_id`, `activity_push_token`,
  `device_id`, `started_at`, `ended_at` — mirrors `push_tokens` but scoped to ActivityKit's
  separate token type.
- **APNs Live Activity push capability**: a second Apple credential (in addition to the standard
  push certificate/key Expo Notifications already uses), configured in `eas.json`/Apple Developer
  portal.
- **`fixture-details-sync` extension**: after upserting new events for a live fixture, look up any
  active `live_activity_tokens` rows for it and send an ActivityKit push update (JSON payload
  shaped per Apple's `content-state` format) in addition to the existing `send-notifications` call.
- **Lifecycle handling**: end the Activity when `fixture.status` becomes `finished`,
  `abandoned`, `postponed`, or `cancelled`, and handle the 8-hour ActivityKit staleness window
  Apple enforces.

### 1.5 Compatibility notes for when this is built

- Everything in this MVP was built to make this addition additive, not a rewrite:
  - `FixtureStatus`/`Fixture` domain types (`src/providers/football/types.ts`) already carry
    everything a Live Activity's content state needs (`status`, `statusMinute`, scores).
  - The polling/refresh strategy (`ARCHITECTURE.md` §5) already treats "live fixture" as a
    first-class state, so triggering an Activity start/stop off `fixture.status` transitions is a
    small addition to `src/app/match/[id].tsx`, not a new data-fetching layer.
  - `fixture-details-sync` already has the single choke point (new-event detection) a Live
    Activity push would need to hook into.

## 2. Other Phase 2 candidates (lower priority, listed for completeness)

- Android release (adaptive icon assets exist; needs a Google Play developer account, Google
  Sign-In alongside Sign in with Apple, and Android notification channels — see `NOTIFICATIONS.md` §3).
- Guest push notification targeting (server-side anonymous device subscriptions — see
  `NOTIFICATIONS.md` §3).
- Per-recipient notification language.
- Match commentary / text feed beyond structured events.
- Widgets (Home Screen, not Lock Screen) showing a favorite team's next fixture.
