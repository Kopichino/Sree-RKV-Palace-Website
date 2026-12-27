begin;
-- A room night is the check-in date, excluding the departure date.
-- Both halves of a full day and two separate functions count as two slots.
lock table public.occupancy, public.room_nights in share row exclusive mode;
alter table public.stays drop constraint stays_rooms_check,
  add constraint stays_rooms_check check (rooms between 1 and 20);
alter table public.room_nights drop constraint room_nights_used_check,
  add constraint room_nights_used_check check (used between 0 and 20),
  add column function_slots smallint not null default 0 check (function_slots between 0 and 2);
alter table public.room_nights
  add constraint separate_room_and_hall_bookings check (function_slots = 0 or used = 0),
  add column remaining smallint generated always as
    (case when function_slots > 0 then 0 else 20 - used end) stored;

-- The same row lock serializes room confirmations and hall reservations.
-- Overlaps fail atomically, preserving the earlier reservation.
insert into public.room_nights(night, used, function_slots)
select day, 0, count(*) from public.occupancy where status='Booked' group by day
on conflict (night) do update set function_slots=excluded.function_slots;

create function private.reserve_function_rooms() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op <> 'INSERT' and old.status='Booked' then
    update public.room_nights set function_slots=function_slots-1 where night=old.day;
  end if;
  if tg_op <> 'DELETE' and new.status='Booked' then
    insert into public.room_nights(night,used,function_slots) values(new.day,0,1)
    on conflict (night) do update set function_slots=public.room_nights.function_slots+1;
  end if;
  return null;
end $$;
revoke all on function private.reserve_function_rooms() from public,anon,authenticated;
create trigger reserve_function_rooms after insert or update or delete on public.occupancy
for each row execute function private.reserve_function_rooms();

-- Visitors see only nightly room counts. No event or slot information is public.
alter policy request_stay on public.stays with check (
  status='requested' and rate=1800
  and arrival >= (now() at time zone (select settings->>'timezone' from public.venue_settings where id=1))::date
  and not exists (select 1 from public.room_nights n
    where n.night>=arrival and n.night<departure and n.remaining<rooms)
);
revoke select on public.occupancy from anon;
alter policy public_calendar on public.occupancy to authenticated
  using(exists(select 1 from public.admin_roles));
revoke select on public.room_nights from anon,authenticated;
grant select(night,remaining) on public.room_nights to anon,authenticated;

-- Update only the original demo profile. Preserve contact and admin settings.
update public.venue_settings set revision=revision+1, settings=settings || jsonb_build_object(
  'name','SREE RKV PALACE',
  'location','Kanchipuram',
  'address','Kanchipuram, Tamil Nadu, India',
  'map','Sree RKV Palace, Kanchipuram, Tamil Nadu, India',
  'description','SREE RKV PALACE is a wedding hall in Kanchipuram. Families can begin their celebrations with a prayer at the Ganesha temple inside the marriage hall (mandabam). The venue has a separate dining hall and 20 guest rooms.',
  'amenities',concat_ws(E'\n','Ganesha temple inside the wedding hall',settings->>'amenities')
) where settings->>'name'='RKV Convention' and settings->>'location'='Hyderabad, India'
and settings->>'demo'='true';

commit;
