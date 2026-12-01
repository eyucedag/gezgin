-- Gezgin — weather cache for the `weather` Edge Function (MET Norway proxy).
-- Forecasts are shared per ~1 km grid cell and kept until MET's Expires time, as MET's terms require.
-- No client access at all: only the Edge Function (service role) reads and writes it.
create table public.weather_cache (
  cell text primary key check (cell ~ '^-?[0-9]{1,3}\.[0-9]{2},-?[0-9]{1,3}\.[0-9]{2}$'),
  payload jsonb not null,
  last_modified text,
  expires_at timestamptz not null,
  fetched_at timestamptz not null default now()
);
alter table public.weather_cache enable row level security;
revoke all on public.weather_cache from anon, authenticated;
