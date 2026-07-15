-- Row Level Security. Enabled on every table; see DATABASE.md §3 for the summary.

alter table competitions enable row level security;
alter table seasons enable row level security;
alter table venues enable row level security;
alter table teams enable row level security;
alter table players enable row level security;
alter table fixtures enable row level security;
alter table fixture_events enable row level security;
alter table fixture_statistics enable row level security;
alter table standings enable row level security;
alter table lineups enable row level security;
alter table profiles enable row level security;
alter table user_favorite_teams enable row level security;
alter table user_notification_preferences enable row level security;
alter table devices enable row level security;
alter table push_tokens enable row level security;
alter table notification_events enable row level security;
alter table provider_sync_logs enable row level security;

-- Reference/cache tables: public read, no client write policy (service-role bypasses RLS entirely).
create policy "public read competitions" on competitions for select using (true);
create policy "public read seasons" on seasons for select using (true);
create policy "public read venues" on venues for select using (true);
create policy "public read teams" on teams for select using (true);
create policy "public read players" on players for select using (true);
create policy "public read fixtures" on fixtures for select using (true);
create policy "public read fixture_events" on fixture_events for select using (true);
create policy "public read fixture_statistics" on fixture_statistics for select using (true);
create policy "public read standings" on standings for select using (true);
create policy "public read lineups" on lineups for select using (true);

-- profiles: a user may only see/edit/delete their own row.
create policy "select own profile" on profiles for select using (auth.uid() = id);
create policy "update own profile" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "delete own profile" on profiles for delete using (auth.uid() = id);

-- user_favorite_teams: full CRUD scoped to the owning user.
create policy "select own favorites" on user_favorite_teams for select using (auth.uid() = user_id);
create policy "insert own favorites" on user_favorite_teams for insert with check (auth.uid() = user_id);
create policy "delete own favorites" on user_favorite_teams for delete using (auth.uid() = user_id);

-- user_notification_preferences: full CRUD scoped to the owning user.
create policy "select own notif prefs" on user_notification_preferences for select using (auth.uid() = user_id);
create policy "insert own notif prefs" on user_notification_preferences for insert with check (auth.uid() = user_id);
create policy "update own notif prefs" on user_notification_preferences for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own notif prefs" on user_notification_preferences for delete using (auth.uid() = user_id);

-- devices / push_tokens / notification_events / provider_sync_logs:
-- intentionally NO client-facing policies. Only the service-role key (used inside Edge
-- Functions) can read or write these tables; anon/authenticated roles get zero access.
