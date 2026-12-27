-- The seven function rooms are permanently outside paid hotel stock.
create table public.room_nights (
  night date primary key,
  used smallint not null check (used between 0 and 14)
);
create table public.stays (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  arrival date not null,
  departure date not null,
  rooms smallint not null check (rooms between 1 and 14),
  guest text not null check (length(trim(guest)) between 1 and 100),
  phone text not null check (phone ~ '^[+]?[0-9]{8,15}$' or (status in ('blocked','cancelled') and phone='')),
  purpose text not null default 'hotel' check(purpose in ('hotel','function')),
  status text not null default 'requested' check(status in ('requested','confirmed','blocked','cancelled')),
  rate integer not null default 1800 check(rate>0),
  total bigint generated always as (case when status='blocked' then 0 else (departure-arrival)*rooms*rate::bigint end) stored,
  check (departure-arrival between 1 and 365)
);
create index stay_dates on public.stays (arrival,departure);
create index stay_queue on public.stays (status,created_at desc);
alter table public.stays enable row level security;
alter table public.room_nights enable row level security;
revoke all on public.stays,public.room_nights from public,anon,authenticated;
grant select on public.room_nights to anon,authenticated;
create policy read_nights on public.room_nights for select to anon,authenticated using(true);
grant select,insert,update on public.stays to authenticated;
create policy manage_stays on public.stays for all to authenticated
 using(exists(select 1 from public.admin_roles))
 with check(exists(select 1 from public.admin_roles));

-- Guests may submit requests only. There is no anonymous read or confirmation permission.
grant insert (id,arrival,departure,rooms,guest,phone,purpose) on public.stays to anon;
create policy request_stay on public.stays for insert to anon with check (
  status='requested' and rate=1800
  and arrival >= (now() at time zone (select settings->>'timezone' from public.venue_settings where id=1))::date
  and not exists(select 1 from public.room_nights n where n.night>=arrival and n.night<departure and n.used+rooms>14)
);

-- Upserts lock each occupied night. The check constraint aborts an entire
-- multi-night confirmation if even one night would exceed capacity.
create function private.allocate_nights() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op <> 'INSERT' and old.status in ('confirmed','blocked') then
   update public.room_nights set used=used-old.rooms where night>=old.arrival and night<old.departure;
 end if;
 if tg_op='DELETE' then return old; end if;
 if new.status in ('confirmed','blocked') then
   insert into public.room_nights(night,used)
   select new.arrival+i,new.rooms from generate_series(0,new.departure-new.arrival-1) i order by i
   on conflict (night) do update set used=public.room_nights.used+excluded.used;
 end if;
 return new;
end $$;
revoke all on function private.allocate_nights() from public,anon,authenticated;
create trigger allocate_stay after insert or update or delete on public.stays for each row execute function private.allocate_nights();

