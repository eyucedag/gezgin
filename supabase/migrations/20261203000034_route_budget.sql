-- Gezgin — route budget (owner decision 2026-12-03): line items with a category, an amount in TRY and an
-- optional stop; the app shows the total, a breakdown per category and, with a people count, per person.
-- Stops are re-created when a route is saved, so an item keeps the stop's name (not its id).

create type public.budget_category as enum ('accommodation', 'transport', 'food', 'entry', 'other');

alter table public.routes add column people_count smallint check (people_count is null or people_count between 1 and 50);

create table public.route_budget_items (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  category public.budget_category not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  amount numeric(12, 2) not null check (amount >= 0 and amount <= 10000000),
  stop_name text check (stop_name is null or char_length(stop_name) <= 120),
  created_at timestamptz not null default now()
);
create index route_budget_items_route_idx on public.route_budget_items (route_id, created_at);

alter table public.route_budget_items enable row level security;
revoke all on public.route_budget_items from anon, authenticated;
grant select on public.route_budget_items to authenticated;
create policy route_budget_read on public.route_budget_items for select to authenticated using (private.can_edit_route(route_id));

create or replace function public.save_route_budget_item(p_id uuid, p_route uuid, p_category public.budget_category, p_title text, p_amount numeric, p_stop_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
  sn text := nullif(btrim(coalesce(p_stop_name, '')), '');
begin
  if not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  if p_id is null then
    if (select count(*) from public.route_budget_items where route_id = p_route) >= 200 then
      raise exception 'at most 200 items' using errcode = 'check_violation';
    end if;
    insert into public.route_budget_items (route_id, category, title, amount, stop_name)
    values (p_route, p_category, btrim(p_title), round(p_amount, 2), sn)
    returning id into rid;
  else
    update public.route_budget_items set category = p_category, title = btrim(p_title), amount = round(p_amount, 2), stop_name = sn
    where id = p_id and route_id = p_route
    returning id into rid;
    if rid is null then
      raise exception 'item not found' using errcode = 'no_data_found';
    end if;
  end if;
  return rid;
end;
$$;

create or replace function public.delete_route_budget_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.route_budget_items i where i.id = p_id and private.can_edit_route(i.route_id);
  if not found then
    raise exception 'item not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create or replace function public.set_route_people(p_route uuid, p_count smallint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  update public.routes set people_count = p_count where id = p_route;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.save_route_budget_item(uuid, uuid, public.budget_category, text, numeric, text)',
    'public.delete_route_budget_item(uuid)',
    'public.set_route_people(uuid, smallint)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
