begin;

-- Leave historical reservations and their original rates intact.
alter table public.stays add column room_type text check(room_type in ('Suite','Studio'));
alter table public.stays alter column rate drop default;
-- The public site only advertises rooms. Keep the staff ledger private.
revoke insert (id,arrival,departure,rooms,guest,phone,purpose) on public.stays from anon;
revoke select (night,remaining) on public.room_nights from anon;
drop policy request_stay on public.stays;
alter policy read_nights on public.room_nights to authenticated
  using(exists(select 1 from public.admin_roles));

create function private.set_stay_rate() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.room_type='Suite' then new.rate:=3000;
  elsif new.room_type='Studio' then new.rate:=2000;
  elsif tg_op='UPDATE' and old.room_type is null then new.rate:=old.rate;
  else raise exception 'Choose a Suite or Studio' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function private.set_stay_rate() from public,anon,authenticated;
create trigger set_stay_rate before insert or update of room_type,rate on public.stays
  for each row execute function private.set_stay_rate();

-- Keep unrelated venue settings and existing media selections.
update public.venue_settings set revision=revision+1, settings=settings || jsonb_build_object(
 'phone','+918610855441','whatsapp','+918610855441',
 'address','Kanchipuram, Tamil Nadu 631501, India',
 'map','Sree RKV Palace, Kanchipuram, Tamil Nadu 631501, India',
 'seats','1,000','dining','300','parking','100',
 'description','SREE RKV PALACE in Kanchipuram brings a wedding hall, a Ganesha temple and guest accommodation together under one roof. The separate dining hall serves vegetarian food only.',
 'amenities',E'Ganesha temple inside the wedding hall\nFully air-conditioned hall\nPrivate bride and groom suites\nStep-free entry and accessible restrooms\nVegetarian dining only'
) where settings->>'name'='SREE RKV PALACE';

-- Keep the old categories available privately without advertising them.
do $$
begin
 if exists(select 1 from public.venue_settings where settings->>'name'='SREE RKV PALACE')
    and exists(select 1 from public.event_types where name='Family functions') then
   update public.event_types set visible=false where name in ('Anniversaries','Corporate events','Cultural events');
   update public.event_types set position=position+100 where name in ('Engagements','Receptions');
   update public.event_types set description='Begin with a prayer at the Ganesha temple before the wedding ceremony.' where name='Weddings';
   update public.event_types set position=2,image='dinner',description='Bring both families together for the exchange of rings and blessings.' where name='Engagements';
   update public.event_types set position=3,image='rings',description='Welcome your guests for an evening reception and a vegetarian feast.' where name='Receptions';
   update public.event_types set description='Gather friends and family for cake, photographs and a birthday meal.' where name='Birthdays';
   update public.event_types set name='Other family functions',description='Enquire directly about naming ceremonies, anniversaries and family gatherings.' where name='Family functions';
 end if;
end $$;
commit;
