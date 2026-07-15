-- Shared updated_at trigger, attached to every mutable table.

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'competitions', 'seasons', 'venues', 'teams', 'players',
    'fixtures', 'fixture_statistics', 'standings',
    'profiles', 'user_notification_preferences', 'push_tokens'
  ]
  loop
    execute format(
      'drop trigger if exists set_updated_at on %I; create trigger set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end;
$$;
