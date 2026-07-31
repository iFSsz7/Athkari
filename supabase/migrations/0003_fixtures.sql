-- Fixtures and everything that hangs off a fixture.

create table if not exists fixtures (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  competition_id uuid not null references competitions (id) on delete restrict,
  season_id uuid not null references seasons (id) on delete restrict,
  home_team_id uuid not null references teams (id) on delete restrict,
  away_team_id uuid not null references teams (id) on delete restrict,
  venue_id uuid references venues (id) on delete set null,
  round text,
  kickoff_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'halftime', 'finished', 'postponed', 'cancelled', 'abandoned')),
  status_minute int,
  home_score int,
  away_score int,
  home_score_ht int,
  away_score_ht int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);
create index if not exists fixtures_kickoff_at_idx on fixtures (kickoff_at);
create index if not exists fixtures_status_idx on fixtures (status);
create index if not exists fixtures_competition_season_idx on fixtures (competition_id, season_id);
create index if not exists fixtures_home_team_idx on fixtures (home_team_id);
create index if not exists fixtures_away_team_idx on fixtures (away_team_id);

create table if not exists fixture_events (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references fixtures (id) on delete cascade,
  provider_event_id text not null,
  team_id uuid references teams (id) on delete set null,
  player_id uuid references players (id) on delete set null,
  related_player_id uuid references players (id) on delete set null,
  player_name text,
  related_player_name text,
  type text not null check (type in (
    'goal', 'own_goal', 'penalty_goal', 'penalty_missed',
    'yellow_card', 'second_yellow_card', 'red_card',
    'substitution', 'var', 'kickoff', 'halftime', 'fulltime', 'other'
  )),
  minute int not null,
  added_time int,
  detail text,
  created_at timestamptz not null default now(),
  unique (fixture_id, provider_event_id)
);
create index if not exists fixture_events_fixture_id_idx on fixture_events (fixture_id);

create table if not exists fixture_statistics (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references fixtures (id) on delete cascade,
  team_id uuid not null references teams (id) on delete cascade,
  formation text,
  possession_pct numeric(5, 2),
  shots_total int,
  shots_on_target int,
  corners int,
  fouls int,
  offsides int,
  saves int,
  yellow_cards int,
  red_cards int,
  updated_at timestamptz not null default now(),
  unique (fixture_id, team_id)
);
create index if not exists fixture_statistics_fixture_id_idx on fixture_statistics (fixture_id);

create table if not exists standings (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions (id) on delete cascade,
  season_id uuid not null references seasons (id) on delete cascade,
  team_id uuid not null references teams (id) on delete cascade,
  position int not null,
  played int not null default 0,
  won int not null default 0,
  drawn int not null default 0,
  lost int not null default 0,
  goals_for int not null default 0,
  goals_against int not null default 0,
  goal_difference int generated always as (goals_for - goals_against) stored,
  points int not null default 0,
  -- Most recent results, oldest→newest, e.g. "LWDWW". Absent when unavailable.
  form text,
  updated_at timestamptz not null default now(),
  unique (season_id, team_id)
);
create index if not exists standings_season_id_idx on standings (season_id);
create index if not exists standings_position_idx on standings (season_id, position);

create table if not exists lineups (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references fixtures (id) on delete cascade,
  team_id uuid not null references teams (id) on delete cascade,
  player_id uuid not null references players (id) on delete cascade,
  role text not null check (role in ('starter', 'substitute')),
  position text,
  shirt_number int,
  formation_slot text,
  is_captain boolean not null default false,
  created_at timestamptz not null default now(),
  unique (fixture_id, team_id, player_id)
);
create index if not exists lineups_fixture_id_idx on lineups (fixture_id);
