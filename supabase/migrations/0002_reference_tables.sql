-- Reference / cache tables populated by Edge Functions from the football data provider.
-- These are never written to directly by the mobile client (see 0006_rls_policies.sql).

create table if not exists competitions (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name_ar text not null,
  name_en text not null,
  short_name_ar text,
  short_name_en text,
  country text not null default 'SA',
  logo_url text,
  -- Array of { type, from, to, label_ar, label_en, color } — see DATABASE.md §4.
  -- Never hardcode qualification/relegation rules in application code.
  qualification_rules jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists seasons (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions (id) on delete cascade,
  provider_id text,
  name text not null,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (competition_id, name)
);
create index if not exists seasons_competition_id_idx on seasons (competition_id);
create index if not exists seasons_is_current_idx on seasons (is_current) where is_current;

create table if not exists venues (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name_ar text not null,
  name_en text not null,
  city_ar text,
  city_en text,
  capacity int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name_ar text not null,
  name_en text not null,
  short_name_ar text,
  short_name_en text,
  -- Placeholder-safe: null/empty until a licensed badge asset is available.
  badge_url text,
  venue_id uuid references venues (id) on delete set null,
  founded_year int,
  is_saudi_club boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists teams_venue_id_idx on teams (venue_id);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  team_id uuid references teams (id) on delete set null,
  name_ar text not null,
  name_en text not null,
  position text,
  shirt_number int,
  nationality text,
  birth_date date,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists players_team_id_idx on players (team_id);
