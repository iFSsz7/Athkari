# Database Design — Saudi Match (Supabase / PostgreSQL)

Migrations live in `supabase/migrations/`, applied in filename order via the Supabase CLI
(`supabase db push` or `supabase migration up`). No Supabase project is provisioned in this
environment, so these migrations are **written but not yet applied or tested against a live
database** — see the blocker list in `README.md`.

## 1. Table overview

### Reference / cache tables (public read, service-role write only)

Populated and refreshed by Edge Functions from the football data provider. Never written to
directly by the mobile client.

| Table                | Purpose                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `competitions`       | League metadata, including **configurable** qualification/relegation zone rules (`qualification_rules jsonb`) — never hardcoded in app code. |
| `seasons`            | Season per competition (e.g. "2025/2026"), with `is_current` flag.                                                                           |
| `venues`             | Stadiums.                                                                                                                                    |
| `teams`              | Clubs, bilingual names, badge URL (placeholder-safe — see licensing checklist).                                                              |
| `players`            | Squad members, bilingual names, photo URL (placeholder-safe).                                                                                |
| `fixtures`           | Matches: teams, kickoff time (UTC in DB, rendered in `Asia/Riyadh` client-side), status, score.                                              |
| `fixture_events`     | Timeline events (goals, cards, subs, VAR…), deduped via `(fixture_id, provider_event_id)`.                                                   |
| `fixture_statistics` | Per-team match stats (possession, shots, corners, …) + `formation`. One row per team per fixture.                                            |
| `standings`          | Per-season table rows: played/won/drawn/lost/GF/GA/GD/points/form.                                                                           |
| `lineups`            | Per-fixture, per-team, per-player role (`starter`/`substitute`), position, shirt number.                                                     |

### User-owned tables (RLS: `auth.uid()` only)

| Table                           | Purpose                                                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`                      | 1:1 with `auth.users`, display name, preferred language. Auto-created on sign-up via trigger.                                                                                   |
| `user_favorite_teams`           | Favorite team IDs per authenticated user. Guest favorites live only on-device (AsyncStorage) until sign-in triggers a merge — see `useFavoritesStore` and `ARCHITECTURE.md` §3. |
| `user_notification_preferences` | Per-user, optionally per-team (`team_id NULL` = global default), toggle for each notification type.                                                                             |

### Device / notification pipeline tables (service-role only; never written directly by client)

| Table                 | Purpose                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `devices`             | One row per app install (anonymous or linked to a user), used to target push notifications.                                     |
| `push_tokens`         | Expo push tokens per device, deactivatable.                                                                                     |
| `notification_events` | Dedupe ledger: `(fixture_id, event_type, event_ref)` is unique so a goal/card is never pushed twice even if a sync job re-runs. |
| `provider_sync_logs`  | Observability for scheduled sync jobs (success/partial/failed, record counts, error text).                                      |

## 2. Conventions

- UUID primary keys (`gen_random_uuid()`) everywhere except the implicit `auth.users` id reused by `profiles`.
- Every provider-sourced table has a `provider_id text` column, indexed/uniquely constrained, so
  upserts key off the vendor's own ID rather than guessing.
- `created_at timestamptz default now()` and `updated_at timestamptz default now()` on all mutable
  tables, with a shared `set_updated_at()` trigger.
- Foreign keys use `on delete cascade` for strictly dependent rows (e.g. `fixture_events` →
  `fixtures`) and `on delete set null`/`restrict` where a parent should be able to disappear
  without silently deleting history (e.g. `players.team_id`).
- Score/stat columns are nullable — the API layer hides unavailable stats rather than rendering
  `0`. A `NULL` possession is not "0% possession".
- Upserts from Edge Functions always upsert on `provider_id` (or the relevant composite unique
  key), never blind insert, to keep re-runs idempotent.

## 3. Row Level Security

RLS is enabled on **every** table. Policy summary:

- Reference/cache tables: one `SELECT` policy for `anon, authenticated` (`USING (true)`); no
  `INSERT`/`UPDATE`/`DELETE` policy for any client role, so only the service-role key (used
  exclusively inside Edge Functions, bypasses RLS) can write.
- `profiles`, `user_favorite_teams`, `user_notification_preferences`: `SELECT`/`INSERT`/`UPDATE`/
  `DELETE` policies scoped to `auth.uid() = user_id` (or `id` for `profiles`).
- `devices`, `push_tokens`, `notification_events`, `provider_sync_logs`: no client-facing policies
  at all. The client never talks to these tables directly — it calls the `register-push-token`
  Edge Function, which uses the service-role key server-side.

## 4. Qualification / relegation configurability

`competitions.qualification_rules` is a JSON array, e.g.:

```json
[
  {
    "type": "continental",
    "from": 1,
    "to": 2,
    "label_ar": "دوري أبطال آسيا",
    "label_en": "AFC Champions League Elite",
    "color": "#1E8E5A"
  },
  {
    "type": "continental",
    "from": 3,
    "to": 3,
    "label_ar": "دوري أبطال آسيا 2 (تصفيات)",
    "label_en": "AFC Champions League 2 (Qualifiers)",
    "color": "#3AA0FF"
  },
  { "type": "relegation", "from": 17, "to": 18, "label_ar": "الهبوط", "label_en": "Relegation", "color": "#D64545" }
]
```

The Standings screen reads this from the competition record (mock provider ships an equivalent
in-memory value) — position-to-color mapping is never hardcoded per league.

## 5. Migration files

1. `0001_extensions.sql` — required Postgres extensions (`pgcrypto` for `gen_random_uuid()`).
2. `0002_reference_tables.sql` — competitions, seasons, venues, teams, players.
3. `0003_fixtures.sql` — fixtures, fixture_events, fixture_statistics, standings, lineups.
4. `0004_user_tables.sql` — profiles (+ auto-create trigger), user_favorite_teams,
   user_notification_preferences.
5. `0005_devices_and_notifications.sql` — devices, push_tokens, notification_events,
   provider_sync_logs.
6. `0006_rls_policies.sql` — enables RLS and creates all policies described above.
7. `0007_functions_triggers.sql` — shared `set_updated_at()` trigger function and attachment to
   every mutable table.

## 6. Applying migrations (once a Supabase project exists)

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

See `README.md` for the full first-time setup walkthrough.
