-- One venue. The only application users with write access are provisioned by a database owner.
create schema if not exists private;
create table public.admin_roles(user_id uuid primary key references auth.users on delete cascade);
alter table public.admin_roles enable row level security;
revoke all on public.admin_roles from public,anon,authenticated;
grant select on public.admin_roles to authenticated;
create policy own_role on public.admin_roles for select to authenticated using(user_id=(select auth.uid()));

create table public.venue_settings(
 id int primary key default 1 check(id=1),
 revision int not null default 0,
 settings jsonb not null check(jsonb_typeof(settings)='object' and length(settings->>'name') between 1 and 80)
);
create table public.albums(position int primary key, name text unique not null check(length(name) between 1 and 60));
create table public.media_assets(
 position int primary key,id text unique not null,album text not null references public.albums(name),
 alt text not null,src text unique not null,video boolean not null,
 check(src ~ '^(/demo/[a-z]+|[a-f0-9-]{36})[.](webp|jpg|png|mp4|webm)$')
);
create index assets_album on public.media_assets(album);
create table public.event_types(
 position int primary key,name text unique not null,description text not null,
 image text not null references public.media_assets(id),visible boolean not null
);
create index events_image on public.event_types(image);
create table public.announcements(
 position int primary key,message text not null,starts date,expires date,published boolean not null,
 check(expires>=starts)
);
create table public.bookings(
 id uuid primary key default gen_random_uuid(),day date not null,
 slot text not null check(slot in ('Morning','Evening','Full day')),
 customer text not null check(length(trim(customer)) between 1 and 120),
 event text not null check(length(event) between 1 and 120),
 notes text not null default '' check(length(notes)<=3000),
 cancelled boolean not null default false
);
create index booking_dates on public.bookings(day) where not cancelled;
create table public.blocked_dates(
 id uuid primary key default gen_random_uuid(),day date not null,
 slot text not null check(slot in ('Morning','Evening','Full day')),
 status text not null check(status in ('Blocked','Maintenance')),
 notes text not null default '' check(length(notes)<=3000)
);
create index block_dates on public.blocked_dates(day);

-- Only the projection is readable by visitors. Its primary key also serializes
-- competing inserts from both source tables, including full-day reservations.
create table public.occupancy(
 day date,slot text check(slot in ('Morning','Evening')),status text not null check(status in ('Booked','Blocked','Maintenance')),
 primary key(day,slot)
);
alter table public.occupancy enable row level security;
revoke all on public.occupancy from public,anon,authenticated;
grant select on public.occupancy to anon,authenticated;
create policy public_calendar on public.occupancy for select to anon,authenticated using(true);

create function private.sync_calendar() returns trigger language plpgsql security definer set search_path='' as $$
declare occupied text;
begin
 if tg_op<>'INSERT' then
   if not coalesce((to_jsonb(old)->>'cancelled')::boolean,false) then
     delete from public.occupancy where day=old.day and (old.slot='Full day' or slot=old.slot);
   end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 if coalesce((to_jsonb(new)->>'cancelled')::boolean,false) then return new; end if;
 occupied:=coalesce(to_jsonb(new)->>'status','Booked');
 insert into public.occupancy(day,slot,status)
 select new.day,s,occupied from unnest(array['Morning','Evening']) s where new.slot='Full day' or new.slot=s;
 return new;
end $$;
revoke all on function private.sync_calendar() from public,anon,authenticated;
create trigger reserve after insert or update or delete on public.bookings for each row execute function private.sync_calendar();
create trigger block_time after insert or update or delete on public.blocked_dates for each row execute function private.sync_calendar();

do $$
declare t text;
begin
 foreach t in array array['venue_settings','media_assets','albums','event_types','announcements','bookings','blocked_dates'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public,anon,authenticated',t);
   execute format('grant select,insert,update,delete on public.%I to authenticated',t);
   execute format('create policy manage on public.%I for all to authenticated using(exists(select 1 from public.admin_roles)) with check(exists(select 1 from public.admin_roles))',t);
   if t not in ('bookings','blocked_dates') then
     execute format('grant select on public.%I to anon',t);
   end if;
   if t in ('venue_settings','albums','media_assets') then
     execute format('create policy browse on public.%I for select to anon,authenticated using(true)',t);
   end if;
 end loop;
end $$;
create policy visible_events on public.event_types for select to anon,authenticated using(visible);
create policy live_notice on public.announcements for select to anon,authenticated using(
 published and (now() at time zone (select settings->>'timezone' from public.venue_settings where id=1))::date
 between coalesce(starts,'-infinity') and coalesce(expires,'infinity')
);

-- A single snapshot avoids tearing between the settings and related lists.
create function public.read_site() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('revision',v.revision,'settings',v.settings,
 'albums',coalesce((select jsonb_agg(name order by position) from public.albums),'[]'),
 'media',coalesce((select jsonb_agg(to_jsonb(m)-'position' order by position) from public.media_assets m),'[]'),
 'events',coalesce((select jsonb_agg(to_jsonb(e)-'position' order by position) from public.event_types e),'[]'),
 'announcements',coalesce((select jsonb_agg(jsonb_build_object('message',message,'start',coalesce(starts::text,''),'end',coalesce(expires::text,''),'published',published) order by position) from public.announcements),'[]'))
 from public.venue_settings v where id=1
$$;
revoke all on function public.read_site() from public;
grant execute on function public.read_site() to anon,authenticated;

create function public.publish_site(payload jsonb) returns int language plpgsql security invoker set search_path='' as $$
declare rev int;
begin
 update public.venue_settings set settings=payload->'settings',revision=revision+1 where id=1 and revision=(payload->>'revision')::int returning revision into rev;
 if not found then raise exception 'Reload before publishing' using errcode='40001'; end if;
 delete from public.announcements where true;
 delete from public.event_types where true;
 delete from public.media_assets where true;
 delete from public.albums where true;
 insert into public.albums select n,x from jsonb_array_elements_text(payload->'albums') with ordinality a(x,n);
 insert into public.media_assets select n,x->>'id',x->>'album',x->>'alt',x->>'src',(x->>'video')::boolean from jsonb_array_elements(payload->'media') with ordinality a(x,n);
 insert into public.event_types select n,x->>'name',x->>'description',x->>'image',(x->>'visible')::boolean from jsonb_array_elements(payload->'events') with ordinality a(x,n);
 insert into public.announcements select n,x->>'message',nullif(x->>'start','')::date,nullif(x->>'end','')::date,(x->>'published')::boolean from jsonb_array_elements(payload->'announcements') with ordinality a(x,n);
 return rev;
end $$;
revoke all on function public.publish_site(jsonb) from public,anon;
grant execute on function public.publish_site(jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('venue','venue',true,41943040,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create policy venue_files on storage.objects for all to authenticated
 using(bucket_id='venue' and exists(select 1 from public.admin_roles))
 with check(bucket_id='venue' and name ~ '^[a-f0-9-]{36}[.](webp|jpg|png|mp4|webm)$' and exists(select 1 from public.admin_roles));
