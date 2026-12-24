-- Everglow V10. Run AFTER supabase.sql and supabase-snowmen.sql. Additive, safe to rerun.
begin;
create table if not exists ev_visitors(id uuid primary key default gen_random_uuid(), token_hash text unique not null,
  display_name text, created_at timestamptz not null default now(), last_seen_at timestamptz not null default now());
create table if not exists ev_village_visitors(slug text references ev_villages(slug) on delete cascade,
  visitor_id uuid references ev_visitors(id) on delete cascade, first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(), visit_count int not null default 1, primary key(slug,visitor_id));
alter table ev_snowmen add column if not exists visitor_id uuid references ev_visitors(id),
  add column if not exists creator_name text not null default 'Visitor', add column if not exists message text;
create table if not exists ev_settings(slug text primary key references ev_villages(slug) on delete cascade,
  allow_snowmen boolean not null default true, allow_guestbook boolean not null default true,
  snow_total int not null default 0, gb_total int not null default 0);
insert into ev_settings(slug,snow_total) select slug,count(*) from ev_snowmen group by slug on conflict do nothing;
create table if not exists ev_guestbook(id uuid primary key default gen_random_uuid(), slug text not null references ev_villages(slug) on delete cascade,
  visitor_id uuid not null references ev_visitors(id), display_name text not null, message text not null,
  ip_hash text not null default '', created_at timestamptz not null default now());
create table if not exists ev_activity(id bigint generated always as identity primary key, slug text not null references ev_villages(slug) on delete cascade,
  actor text not null, action text not null, target uuid, created_at timestamptz not null default now());
create index if not exists ev_activity_i on ev_activity(slug,created_at);
create index if not exists ev_guestbook_i on ev_guestbook(slug,created_at);
alter table ev_visitors enable row level security; alter table ev_village_visitors enable row level security;
alter table ev_settings enable row level security; alter table ev_guestbook enable row level security; alter table ev_activity enable row level security;
revoke all on ev_visitors,ev_village_visitors,ev_settings,ev_guestbook,ev_activity from anon,authenticated;

create or replace function ev_is_host(p_slug text,p_key text) returns boolean language sql security definer set search_path=public as
$$ select exists(select 1 from ev_villages where slug=p_slug and key_hash=ev_hash(p_key)) $$;

create or replace function ev_log() returns trigger language plpgsql security definer set search_path=public as $$
declare r jsonb; kind text := case tg_table_name when 'ev_snowmen' then 'snowman' else 'message' end;
begin
  if tg_op='DELETE' then r:=to_jsonb(old); else r:=to_jsonb(new); end if;
  if not exists(select 1 from ev_villages where slug=r->>'slug') then return null; end if;
  insert into ev_activity(slug,actor,action,target) values(r->>'slug', coalesce(r->>'creator_name',r->>'display_name','Visitor'),
    kind || case when tg_op='DELETE' then ' removed' else ' added' end, (r->>'id')::uuid);
  if tg_op='INSERT' then
    insert into ev_settings(slug) values(r->>'slug') on conflict do nothing;
    update ev_settings set snow_total=snow_total+(kind='snowman')::int, gb_total=gb_total+(kind='message')::int where slug=r->>'slug';
  end if;
  return null;
end $$;
drop trigger if exists ev_log on ev_snowmen; create trigger ev_log after insert or delete on ev_snowmen for each row execute function ev_log();
drop trigger if exists ev_log on ev_guestbook; create trigger ev_log after insert or delete on ev_guestbook for each row execute function ev_log();

create or replace function ev_visit(p_slug text,p_token text,p_name text default null,p_key text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v uuid; v_last timestamptz; v_new_session boolean := false;
begin
  if length(coalesce(p_token,''))<32 or not exists(select 1 from ev_villages where slug=p_slug) then raise exception 'Invalid visit.'; end if;
  select id into v from ev_visitors where token_hash=ev_hash(p_token);
  if v is null then
    if (select count(*) from ev_village_visitors where slug=p_slug and first_seen_at>now()-interval '1 minute')>=60 then raise exception 'Too many new visitors. Try shortly.'; end if;
    insert into ev_visitors(token_hash) values(ev_hash(p_token)) on conflict(token_hash) do update set last_seen_at=now() returning id into v;
  end if;
  update ev_visitors set last_seen_at=now(), display_name=coalesce(nullif(left(trim(p_name),24),''),display_name) where id=v;
  if ev_is_host(p_slug,p_key) then return; end if;
  select last_seen_at into v_last from ev_village_visitors where slug=p_slug and visitor_id=v;
  v_new_session := not found or v_last < now()-interval '30 minutes';
  insert into ev_village_visitors as x(slug,visitor_id) values(p_slug,v) on conflict(slug,visitor_id) do update
    set visit_count=x.visit_count+(x.last_seen_at<now()-interval '30 minutes')::int, last_seen_at=now();
  if v_new_session then
    insert into ev_activity(slug,actor,action) values(p_slug,coalesce(nullif(left(trim(p_name),24),''),'A visitor'),'entered the village');
  end if;
  delete from ev_activity where slug=p_slug and created_at<now()-interval '90 days';
end $$;

-- replaces the V9 function: pause switch, limits, and no more deleting old snowmen
create or replace function ev_snow_add(p_slug text,p_x int,p_y int,p_design jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare v_ip text; v_id uuid;
begin
  perform 1 from ev_villages where slug=p_slug for update;
  if not found then raise exception 'That village does not exist.'; end if;
  if exists(select 1 from ev_settings where slug=p_slug and not allow_snowmen) then raise exception 'Snowman building is paused.'; end if;
  if p_x is null or p_y is null or p_x not between 70 and 1530 or p_y not between 140 and 1350
    or jsonb_typeof(p_design) is distinct from 'object' or length(p_design::text)>300 then raise exception 'That snowman could not be built.'; end if;
  v_ip:=ev_hash(p_slug||split_part(coalesce(nullif(current_setting('request.headers',true),'')::json->>'x-forwarded-for',''),',',1));
  if (select count(*) from ev_snowmen where slug=p_slug and ip_hash=v_ip and created_at>now()-interval '10 minutes')>=5
    or (select count(*) from ev_snowmen where slug=p_slug and created_at>now()-interval '1 minute')>=10 then raise exception 'Please wait before building more snowmen.'; end if;
  if (select count(*) from ev_snowmen where slug=p_slug)>=30 then raise exception 'The snowman yard is full (30).'; end if;
  insert into ev_snowmen(slug,x,y,design,ip_hash) values(p_slug,p_x,p_y,p_design,v_ip) returning id into v_id;
  return v_id;
end $$;

create or replace function ev_snow_build(p_slug text,p_x int,p_y int,p_design jsonb,p_owner text) returns uuid
language plpgsql security definer set search_path=public as $$
declare v_id uuid; v ev_visitors;
begin
  v_id:=ev_snow_add(p_slug,p_x,p_y,p_design);
  select * into v from ev_visitors where token_hash=ev_hash(p_owner);
  update ev_snowmen set owner_hash=ev_hash(p_owner), visitor_id=v.id, creator_name=coalesce(v.display_name,'Visitor') where id=v_id;
  update ev_activity set actor=coalesce(v.display_name,'Visitor') where target=v_id;
  return v_id;
end $$;

-- one function for the panel. p_action: list, note, post, delete, pause_snow, pause_book
create or replace function ev_panel(p_slug text,p_token text,p_key text,p_action text,p_id uuid default null,p_text text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h boolean:=ev_is_host(p_slug,p_key); t text:=ev_hash(p_token); v ev_visitors; v_ip text; r jsonb;
begin
  perform 1 from ev_villages where slug=p_slug for update;
  if not found then raise exception 'That village does not exist.'; end if;
  select * into v from ev_visitors where token_hash=t;
  if p_action='note' then
    if exists(select 1 from ev_settings where slug=p_slug and not allow_snowmen) then raise exception 'Snowmen are paused.'; end if;
    update ev_snowmen set message=nullif(left(trim(p_text),120),'') where slug=p_slug and id=p_id and owner_hash=t;
  elsif p_action='post' then
    if exists(select 1 from ev_settings where slug=p_slug and not allow_guestbook) then raise exception 'The guestbook is paused.'; end if;
    if v.display_name is null or length(trim(coalesce(p_text,''))) not between 1 and 300 then raise exception 'Use a nickname and 1-300 characters.'; end if;
    v_ip:=ev_hash(p_slug||split_part(coalesce(nullif(current_setting('request.headers',true),'')::json->>'x-forwarded-for',''),',',1));
    if (select count(*) from ev_guestbook where slug=p_slug and (visitor_id=v.id or ip_hash=v_ip) and created_at>now()-interval '10 minutes')>=5
      or (select count(*) from ev_guestbook where slug=p_slug and created_at>now()-interval '1 minute')>=30
      or (select count(*) from ev_guestbook where slug=p_slug)>=500 then raise exception 'The guestbook is busy or full.'; end if;
    insert into ev_guestbook(slug,visitor_id,display_name,message,ip_hash) values(p_slug,v.id,v.display_name,trim(p_text),v_ip);
  elsif p_action='delete' then
    delete from ev_guestbook where slug=p_slug and id=p_id and (h or visitor_id=v.id);
    if not found then raise exception 'You cannot delete that.'; end if;
  elsif p_action in ('pause_snow','pause_book') then
    if not h then raise exception 'Only the host can do that.'; end if;
    insert into ev_settings(slug) values(p_slug) on conflict do nothing;
    update ev_settings set allow_snowmen=allow_snowmen<>(p_action='pause_snow'), allow_guestbook=allow_guestbook<>(p_action='pause_book') where slug=p_slug;
  end if;
  r:=jsonb_build_object('host',h,
    'snow',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',design->>'name','by',creator_name,'note',message,'mine',owner_hash=t) order by created_at),'[]') from ev_snowmen where slug=p_slug),
    'book',(select coalesce(jsonb_agg(to_jsonb(q)),'[]') from (select id,display_name "by",message note,coalesce(visitor_id=v.id,false) mine from ev_guestbook where slug=p_slug order by created_at desc limit 100) q));
  if h then r:=r||jsonb_build_object(
    'settings',(select to_jsonb(s) from ev_settings s where slug=p_slug),
    'stats',(select jsonb_build_object('visits',coalesce(sum(visit_count),0),'unique',count(*),'online',count(*) filter(where last_seen_at>now()-interval '90 seconds')) from ev_village_visitors where slug=p_slug),
    'activity',(select coalesce(jsonb_agg(actor||': '||action order by created_at desc),'[]') from (select * from ev_activity where slug=p_slug order by created_at desc limit 15) a));
  end if;
  return r;
end $$;

revoke all on function ev_is_host(text,text),ev_log(),ev_visit(text,text,text,text),ev_panel(text,text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function ev_visit(text,text,text,text),ev_panel(text,text,text,text,uuid,text) to anon,authenticated;
-- Keep the existing V9 snowman RPCs callable after replacement.
grant execute on function ev_snow_add(text,int,int,jsonb),ev_snow_build(text,int,int,jsonb,text),ev_snow_remove(text,uuid,text) to anon,authenticated;
commit;
