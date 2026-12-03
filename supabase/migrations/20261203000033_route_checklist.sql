-- Gezgin — route checklist (owner decision 2026-12-03): one checkable to-do / packing list per route.
-- private.can_edit_route is the single place that decides who may change a route's list (owner now;
-- collaborators join it in a later migration).

create or replace function private.can_edit_route(p_route uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.routes r where r.id = p_route and r.owner_id = auth.uid());
$$;
revoke all on function private.can_edit_route(uuid) from public, anon;
grant execute on function private.can_edit_route(uuid) to authenticated;

create table public.route_checklist_items (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 200),
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index route_checklist_items_route_idx on public.route_checklist_items (route_id, position);

alter table public.route_checklist_items enable row level security;
revoke all on public.route_checklist_items from anon, authenticated;
grant select on public.route_checklist_items to authenticated;
create policy route_checklist_read on public.route_checklist_items for select to authenticated using (private.can_edit_route(route_id));

create or replace function public.add_route_checklist_item(p_route uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  if not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  if (select count(*) from public.route_checklist_items where route_id = p_route) >= 200 then
    raise exception 'at most 200 items' using errcode = 'check_violation';
  end if;
  insert into public.route_checklist_items (route_id, text, position)
  values (p_route, btrim(p_text), coalesce((select max(position) + 1 from public.route_checklist_items where route_id = p_route), 0))
  returning id into rid;
  return rid;
end;
$$;

create or replace function public.set_route_checklist_item(p_id uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.route_checklist_items i set done = p_done where i.id = p_id and private.can_edit_route(i.route_id);
  if not found then
    raise exception 'item not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create or replace function public.delete_route_checklist_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.route_checklist_items i where i.id = p_id and private.can_edit_route(i.route_id);
  if not found then
    raise exception 'item not found' using errcode = 'no_data_found';
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.add_route_checklist_item(uuid, text)',
    'public.set_route_checklist_item(uuid, boolean)',
    'public.delete_route_checklist_item(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
