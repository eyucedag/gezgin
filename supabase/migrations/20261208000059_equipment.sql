-- Gezgin — personal equipment (owner request 2026-12-08): a private list of one's gear with notes,
-- the next maintenance date and a log of past maintenance. Only the owner can see or change it.
create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  notes text not null default '' check (char_length(notes) <= 2000),
  next_maintenance_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index equipment_owner_idx on public.equipment (owner_id, name);
create trigger equipment_set_updated_at before update on public.equipment for each row execute function private.set_updated_at();

create table public.equipment_maintenance (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment (id) on delete cascade,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  done_on date not null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index equipment_maintenance_idx on public.equipment_maintenance (equipment_id, done_on desc);

alter table public.equipment enable row level security;
alter table public.equipment_maintenance enable row level security;
revoke all on public.equipment, public.equipment_maintenance from anon, authenticated;
grant select, insert, update, delete on public.equipment, public.equipment_maintenance to authenticated;

create policy equipment_own on public.equipment for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy equipment_maintenance_own on public.equipment_maintenance for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid())
            and exists (select 1 from public.equipment e where e.id = equipment_id and e.owner_id = (select auth.uid())));

-- At most 200 items per person.
create or replace function private.equipment_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.equipment where owner_id = new.owner_id) >= 200 then
    raise exception 'too many items' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger equipment_limit before insert on public.equipment for each row execute function private.equipment_limit();
