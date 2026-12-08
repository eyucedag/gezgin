-- Gezgin — equipment maintenance reminders (owner request 2026-12-08): 7, 3 and 1 days before
-- next_maintenance_on, at 14:00 Europe/Istanbul, in the same daily job slot as route reminders.
alter type public.notification_type add value if not exists 'equipment_maintenance_due';

create or replace function private.send_equipment_reminders(p_today date default (now() at time zone 'Europe/Istanbul')::date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer := 0;
  e record;
begin
  for e in
    select x.id, x.owner_id, x.name, (x.next_maintenance_on - p_today) as days
    from public.equipment x
    where x.next_maintenance_on - p_today in (7, 3, 1)
  loop
    perform private.notify(e.owner_id, 'equipment_maintenance_due', jsonb_build_object('equipment_id', e.id, 'name', e.name, 'days', e.days));
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function private.send_equipment_reminders(date) from public, anon, authenticated;

do $outer$
begin
  if to_regnamespace('cron') is null then
    return;
  end if;
  perform cron.schedule('equipment-reminders', '1 11 * * *', $job$ select private.send_equipment_reminders(); $job$);
end
$outer$;
