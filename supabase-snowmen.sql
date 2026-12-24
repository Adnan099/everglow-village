-- Lets friends see each other's snowmen. Run once in Supabase > SQL Editor,
-- AFTER supabase.sql. It only adds new things; villages and letters are not touched.

create table if not exists public.ev_snowmen (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null references public.ev_villages(slug) on delete cascade,
  x           int  not null,
  y           int  not null,
  design      jsonb not null,
  ip_hash     text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists ev_snowmen_slug on public.ev_snowmen(slug, created_at);
alter table public.ev_snowmen enable row level security;
revoke all on public.ev_snowmen from anon, authenticated;

create or replace function public.ev_snow_list(p_slug text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'x', x, 'y', y, 'design', design) order by created_at), '[]'::jsonb)
  from ev_snowmen where slug = p_slug
$$;

create or replace function public.ev_snow_add(p_slug text, p_x int, p_y int, p_design jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_ip text; v_id uuid;
begin
  perform 1 from ev_villages where slug = p_slug for update;
  if not found then raise exception 'That village does not exist.'; end if;
  if p_x is null or p_y is null or p_x not between 70 and 1530 or p_y not between 140 and 1350
    or jsonb_typeof(p_design) is distinct from 'object' or length(p_design::text) > 300
    then raise exception 'That snowman could not be built.'; end if;

  v_ip := ev_hash(p_slug || split_part(coalesce(
            nullif(current_setting('request.headers', true),'')::json ->> 'x-forwarded-for',''), ',', 1));
  if (select count(*) from ev_snowmen where slug = p_slug and ip_hash = v_ip
        and created_at > now() - interval '10 minutes') >= 5
    then raise exception 'You have built lots of snowmen! Please wait a few minutes.'; end if;

  insert into ev_snowmen(slug, x, y, design, ip_hash) values (p_slug, p_x, p_y, p_design, v_ip) returning id into v_id;
  -- a village keeps its newest 30 snowmen
  delete from ev_snowmen where slug = p_slug and id not in
    (select id from ev_snowmen where slug = p_slug order by created_at desc limit 30);
  return v_id;
end $$;

create or replace function public.ev_snow_clear(p_slug text, p_key text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from ev_villages where slug = p_slug and key_hash = ev_hash(p_key))
    then raise exception 'Only the host can do that.'; end if;
  delete from ev_snowmen where slug = p_slug;
  return true;
end $$;

revoke all on function public.ev_snow_list(text)               from public;
revoke all on function public.ev_snow_add(text,int,int,jsonb)  from public;
revoke all on function public.ev_snow_clear(text,text)         from public;
grant execute on function public.ev_snow_list(text)              to anon, authenticated;
grant execute on function public.ev_snow_add(text,int,int,jsonb) to anon, authenticated;
grant execute on function public.ev_snow_clear(text,text)        to anon, authenticated;

-- ---------- removing your own snowman ----------
alter table public.ev_snowmen add column if not exists owner_hash text not null default '';

create or replace function public.ev_snow_build(p_slug text, p_x int, p_y int, p_design jsonb, p_owner text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  v_id := ev_snow_add(p_slug, p_x, p_y, p_design);
  update ev_snowmen set owner_hash = ev_hash(p_owner) where id = v_id;
  return v_id;
end $$;

-- the builder can remove their snowman; the host (with the host key) can remove any
create or replace function public.ev_snow_remove(p_slug text, p_id uuid, p_owner text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  delete from ev_snowmen where slug = p_slug and id = p_id and (
    owner_hash = ev_hash(p_owner)
    or exists (select 1 from ev_villages where slug = p_slug and key_hash = ev_hash(p_owner)));
  if not found then raise exception 'Only the builder or the host can remove that snowman.'; end if;
  return true;
end $$;

revoke all on function public.ev_snow_build(text,int,int,jsonb,text) from public;
revoke all on function public.ev_snow_remove(text,uuid,text) from public;
grant execute on function public.ev_snow_build(text,int,int,jsonb,text) to anon, authenticated;
grant execute on function public.ev_snow_remove(text,uuid,text) to anon, authenticated;
