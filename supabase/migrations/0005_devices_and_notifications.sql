-- Device / push-token / notification-pipeline tables.
-- These are written exclusively by Edge Functions using the service-role key (see 0006_rls_policies.sql) —
-- the mobile client never inserts into these tables directly, it calls the register-push-token function.

create table if not exists devices (
  id uuid primary key default gen_random_uuid(),
  -- Nullable: a guest install has no user yet. Linked once the user signs in.
  user_id uuid references auth.users (id) on delete set null,
  device_identifier text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  app_version text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists devices_user_id_idx on devices (user_id);

create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references devices (id) on delete cascade,
  expo_push_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_device_id_idx on push_tokens (device_id);
create index if not exists push_tokens_active_idx on push_tokens (is_active) where is_active;

-- Dedupe ledger so a given fixture event is never pushed twice, even across re-run sync jobs.
create table if not exists notification_events (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references fixtures (id) on delete cascade,
  event_type text not null,
  -- e.g. the fixture_events.provider_event_id, or a synthetic key like 'status:halftime'.
  event_ref text not null,
  sent_at timestamptz not null default now(),
  unique (fixture_id, event_type, event_ref)
);

create table if not exists provider_sync_logs (
  id uuid primary key default gen_random_uuid(),
  job_name text not null,
  status text not null check (status in ('success', 'partial', 'failed')),
  started_at timestamptz not null,
  finished_at timestamptz,
  records_processed int,
  error_message text,
  created_at timestamptz not null default now()
);
create index if not exists provider_sync_logs_job_name_idx on provider_sync_logs (job_name, started_at desc);
