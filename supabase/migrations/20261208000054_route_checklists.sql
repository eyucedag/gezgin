-- Gezgin — several named checklists per route (owner request 2026-12-08), items can be edited.
-- Additive: existing items move into one list per route named "Liste"; nothing is deleted.

create table public.route_checklists (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index route_checklists_route_idx on public.route_checklists (route_id, position);
alter table public.route_checklists enable row level security;
revoke all on public.route_checklists from anon, authenticated;
grant select on public.route_checklists to authenticated;
create policy route_checklists_read on public.route_checklists for select to authenticated using (private.can_edit_route(route_id));

alter table public.route_checklist_items add column list_id uuid references public.route_checklists (id) on delete cascade;
create index route_checklist_items_list_idx on public.route_checklist_items (list_id, position);

-- Existing items: one list per route.
insert into public.route_checklists (route_id, title)
select distinct route_id, 'Liste' from public.route_checklist_items;
update public.route_checklist_items i set list_id = l.id from public.route_checklists l where l.route_id = i.route_id and i.list_id is null;

create or replace function public.add_route_checklist(p_route uuid, p_title text)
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
  if (select count(*) from public.route_checklists where route_id = p_route) >= 20 then
    raise exception 'at most 20 lists' using errcode = 'check_violation';
  end if;
  insert into public.route_checklists (route_id, title, position)
  values (p_route, btrim(p_title), coalesce((select max(position) + 1 from public.route_checklists where route_id = p_route), 0))
  returning id into rid;
  return rid;
end;
$$;

create or replace function public.rename_route_checklist(p_id uuid, p_title text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.route_checklists l set title = btrim(p_title) where l.id = p_id and private.can_edit_route(l.route_id);
  if not found then
    raise exception 'list not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- Deletes the list and its items.
create or replace function public.delete_route_checklist(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.route_checklists l where l.id = p_id and private.can_edit_route(l.route_id);
  if not found then
    raise exception 'list not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create or replace function public.add_route_checklist_list_item(p_list uuid, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
  r uuid;
begin
  select l.route_id into r from public.route_checklists l where l.id = p_list;
  if r is null or not private.can_edit_route(r) then
    raise exception 'list not found' using errcode = 'no_data_found';
  end if;
  if (select count(*) from public.route_checklist_items where route_id = r) >= 200 then
    raise exception 'at most 200 items' using errcode = 'check_violation';
  end if;
  insert into public.route_checklist_items (route_id, list_id, text, position)
  values (r, p_list, btrim(p_text), coalesce((select max(position) + 1 from public.route_checklist_items where list_id = p_list), 0))
  returning id into rid;
  return rid;
end;
$$;

create or replace function public.edit_route_checklist_item(p_id uuid, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.route_checklist_items i set text = btrim(p_text) where i.id = p_id and private.can_edit_route(i.route_id);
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
    'public.add_route_checklist(uuid, text)',
    'public.rename_route_checklist(uuid, text)',
    'public.delete_route_checklist(uuid)',
    'public.add_route_checklist_list_item(uuid, text)',
    'public.edit_route_checklist_item(uuid, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
