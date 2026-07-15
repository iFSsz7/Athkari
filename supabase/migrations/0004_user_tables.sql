-- User-owned tables. RLS restricts every row to its owning auth.uid() — see 0006_rls_policies.sql.

create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferred_language text not null default 'ar' check (preferred_language in ('ar', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, preferred_language)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'preferred_language', 'ar'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create table if not exists user_favorite_teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  team_id uuid not null references teams (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, team_id)
);
create index if not exists user_favorite_teams_user_id_idx on user_favorite_teams (user_id);

create table if not exists user_notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- NULL team_id = the user's global default preferences.
  team_id uuid references teams (id) on delete cascade,
  match_starting_soon boolean not null default true,
  match_started boolean not null default true,
  goal boolean not null default true,
  red_card boolean not null default true,
  halftime boolean not null default false,
  fulltime boolean not null default true,
  lineup_available boolean not null default false,
  match_postponed boolean not null default true,
  updated_at timestamptz not null default now()
);
-- Partial-unique trick: only one global (team_id IS NULL) row per user, and one row per (user, team).
create unique index if not exists user_notification_prefs_global_uidx
  on user_notification_preferences (user_id) where team_id is null;
create unique index if not exists user_notification_prefs_team_uidx
  on user_notification_preferences (user_id, team_id) where team_id is not null;
