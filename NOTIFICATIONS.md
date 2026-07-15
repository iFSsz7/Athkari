# Notifications — Saudi Match

## 1. Client-side flow

1. **Contextual permission prompt.** The app never requests notification permission on launch.
   `src/app/(tabs)/more/notifications.tsx` shows an explanatory card (`notifications.permissionTitle`
   / `permissionBody`, localized) with an explicit "Enable notifications" action, wired through
   `useNotificationPermissions` (`src/hooks/useNotificationPermissions.ts`). If the user previously
   denied permission, the same screen deep-links to system settings instead of re-prompting.
2. **Token registration.** Once permission is granted, `usePushTokenRegistration`
   (`src/hooks/usePushTokenRegistration.ts`) fetches an Expo push token
   (`Notifications.getExpoPushTokenAsync`) and calls the `register-push-token` Edge Function with
   a stable per-install `deviceIdentifier` (`src/lib/deviceId.ts` — a random UUID persisted in
   AsyncStorage, not a hardware identifier) plus the current auth session, if any. No-ops on a
   simulator/emulator (`Device.isDevice` guard) and when Supabase isn't configured (mock mode).
3. **Preferences.** `useNotificationPreferencesStore` (`src/stores/useNotificationPreferencesStore.ts`)
   holds a global default plus optional per-team overrides for eight notification types (match
   starting soon, match started, goal, red card, half-time, full-time, lineup available, match
   postponed/cancelled). `resolveNotificationPreference` implements "per-team override wins, else
   fall back to the global default" — unit-tested in `__tests__/stores/notificationPreferences.test.ts`.
   These are currently local-only (AsyncStorage); syncing them to `user_notification_preferences`
   for signed-in users is the next increment (mirrors the favorites merge pattern in
   `src/lib/favoritesSync.ts`).
4. **Deep linking.** `useNotificationDeepLinkRouting` (`src/hooks/useNotificationDeepLinkRouting.ts`)
   listens for notification taps (both while running and on cold start via
   `getLastNotificationResponseAsync`) and routes into `/match/[id]` or `/team/[id]`.
   `src/lib/notificationDeepLink.ts` validates the payload against a strict schema before
   navigating — an unrecognized or malformed `deepLink` value is silently ignored rather than
   routed anywhere, satisfying "validate deep-link parameters".
5. **Dev-only test notification.** The notifications screen shows a "[Dev] Send test notification"
   link when `__DEV__` is true, firing a local notification (`src/lib/devNotifications.ts`) that
   exercises the same foreground-presentation and deep-link data shape a real push would use,
   without requiring a live backend.

## 2. Backend pipeline (Edge Functions)

- `register-push-token` — validates the request body with Zod, upserts a `devices` row (keyed on
  `device_identifier`) and a `push_tokens` row (keyed on `expo_push_token`), using the
  service-role key so RLS never blocks this write.
- `send-notifications` — given `{ fixtureId, teamId, eventType, eventRef, ... }`:
  1. **Dedupe** via an upsert into `notification_events` with `ignoreDuplicates: true` on the
     `(fixture_id, event_type, event_ref)` unique constraint. If the row already existed, the
     function returns immediately — the same goal/card is never pushed twice even if a sync job
     re-runs.
  2. Resolves target users: everyone who favorited `teamId`, filtered by their resolved
     preference (per-team override, else global default) for `eventType`.
  3. Loads their active `push_tokens` and calls the Expo push API in batches of 100.
- `fixtures-sync` / `fixture-details-sync` — scheduled jobs (see `DATA_PROVIDER_SETUP.md`) that
  are the intended callers of `send-notifications`, invoked right after a new event is detected.
  **Not yet wired to a real provider** — the fetch functions are documented TODOs.

## 3. What is NOT implemented yet

- **Guest (anonymous) push targeting.** Favorites/preferences for guests live only on-device
  (`useFavoritesStore`, `useNotificationPreferencesStore`), so `send-notifications` can currently
  only target signed-in users with server-side favorites. Supporting guest push would mean storing
  an anonymous device's team subscriptions server-side (e.g. a nullable-`user_id` row keyed on
  `device_identifier`) — deliberately deferred past MVP to avoid a second, parallel preferences
  model.
- **End-to-end delivery verification.** Without a live Supabase project or a contracted football
  data provider, the full pipeline (real goal event → `fixture-details-sync` → `send-notifications`
  → Expo push → device) has not been exercised against real match data. The dev-only local
  notification proves the client-side presentation + deep-link path only.
- **Per-recipient language.** `send-notifications` currently sends the Arabic title/body to every
  recipient; joining `profiles.preferred_language` per push token is a small follow-up (see the
  `TODO` comment in `supabase/functions/send-notifications/index.ts`).
- **Android notification channels.** `expo-notifications`' Android channel API
  (`setNotificationChannelAsync`) is not yet configured — required before an Android release so
  goal/red-card notifications can use a distinct high-priority channel from e.g. app-update
  notices.

## 4. Notification types (client + DB)

| Key (client)        | DB column             | Default |
| ------------------- | --------------------- | ------- |
| `matchStartingSoon` | `match_starting_soon` | on      |
| `matchStarted`      | `match_started`       | on      |
| `goal`              | `goal`                | on      |
| `redCard`           | `red_card`            | on      |
| `halftime`          | `halftime`            | off     |
| `fulltime`          | `fulltime`            | on      |
| `lineupAvailable`   | `lineup_available`    | off     |
| `matchPostponed`    | `match_postponed`     | on      |

See `src/stores/useNotificationPreferencesStore.ts` (client defaults) and
`supabase/migrations/0004_user_tables.sql` (`user_notification_preferences`, same defaults).
