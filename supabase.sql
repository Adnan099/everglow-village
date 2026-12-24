-- Everglow Village: run this whole file once in Supabase > SQL Editor.
-- The browser can never read the tables. It can only call the functions below,
-- and they refuse to hand out messages before 25 December.

create table if not exists public.ev_villages (
  slug        text primary key,
  name        text not null,
  host        text not null,
  greeting    text not null default '',
  theme       text not null default 'frost',
  audience    text not null default 'everyone' check (audience in ('everyone','host')),
  key_hash    text not null,
  reveal_at   timestamptz not null,
  accepting   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.ev_gifts (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null references public.ev_villages(slug) on delete cascade,
  sender      text not null default '',
  message     text not null,
  emoji       text not null default '🎁',
  ip_hash     text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists ev_gifts_slug on public.ev_gifts(slug, created_at);

alter table public.ev_villages enable row level security;
alter table public.ev_gifts    enable row level security;
revoke all on public.ev_villages from anon, authenticated;
revoke all on public.ev_gifts    from anon, authenticated;

create or replace function public.ev_hash(t text) returns text
language sql immutable as $$ select encode(sha256(convert_to(coalesce(t,''),'UTF8')),'hex') $$;

create or replace function public.ev_create(
  p_name text, p_host text, p_greeting text, p_theme text,
  p_audience text, p_timezone text, p_key text
) returns text language plpgsql security definer set search_path = public as $$
declare
  v_slug text := replace(gen_random_uuid()::text, '-', '');
  v_local timestamp;
  v_year int;
begin
  if length(trim(coalesce(p_name,''))) not between 1 and 50 then raise exception 'Give your village a name (1-50 characters).'; end if;
  if length(trim(coalesce(p_host,''))) not between 1 and 40 then raise exception 'Enter your name (1-40 characters).'; end if;
  if length(coalesce(p_key,'')) < 32 then raise exception 'Invalid owner key.'; end if;
  if not exists (select 1 from pg_timezone_names where name = p_timezone) then p_timezone := 'UTC'; end if;

  -- The database picks the date, so nobody can choose an earlier one.
  v_local := now() at time zone p_timezone;
  v_year  := extract(year from v_local);
  if v_local::date > make_date(v_year, 12, 25) then v_year := v_year + 1; end if;

  insert into ev_villages(slug, name, host, greeting, theme, audience, key_hash, reveal_at)
  values (v_slug, trim(p_name), trim(p_host), left(coalesce(p_greeting,''),180),
          case when p_theme in ('frost','ember','aurora','candy') then p_theme else 'frost' end,
          case when p_audience = 'host' then 'host' else 'everyone' end,
          ev_hash(p_key),
          make_timestamp(v_year, 12, 25, 0, 0, 0) at time zone p_timezone);
  return v_slug;
end $$;

create or replace function public.ev_get(p_slug text, p_key text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v ev_villages; is_host boolean; is_open boolean; can_read boolean; g jsonb;
begin
  select * into v from ev_villages where slug = p_slug;
  if not found then return null; end if;
  is_host  := ev_hash(p_key) = v.key_hash;
  is_open  := now() >= v.reveal_at;
  can_read := is_open and (v.audience = 'everyone' or is_host);

  -- Before the reveal (even for the host) only the ornament is sent: no name, no text.
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'emoji', emoji,
           'sender',  case when can_read then sender  end,
           'message', case when can_read then message end
         ) order by created_at), '[]'::jsonb)
    into g from ev_gifts where slug = p_slug;

  return jsonb_build_object(
    'slug', v.slug, 'name', v.name, 'host', v.host, 'greeting', v.greeting,
    'theme', v.theme, 'audience', v.audience, 'reveal_at', v.reveal_at,
    'server_now', now(), 'is_open', is_open, 'is_host', is_host,
    'accepting', v.accepting, 'gifts', g);
end $$;

create or replace function public.ev_send(p_slug text, p_sender text, p_message text, p_emoji text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v ev_villages; v_ip text;
begin
  select * into v from ev_villages where slug = p_slug for update;
  if not found then raise exception 'That village does not exist.'; end if;
  if not v.accepting then raise exception 'The post office of this village is closed.'; end if;
  if length(trim(coalesce(p_message,''))) not between 1 and 500 then raise exception 'Write between 1 and 500 characters.'; end if;

  v_ip := ev_hash(p_slug || split_part(coalesce(
            nullif(current_setting('request.headers', true),'')::json ->> 'x-forwarded-for',''), ',', 1));
  if (select count(*) from ev_gifts where slug = p_slug and ip_hash = v_ip
        and created_at > now() - interval '10 minutes') >= 10
    then raise exception 'That is a lot of letters! Please wait a few minutes.'; end if;
  if (select count(*) from ev_gifts where slug = p_slug) >= 500
    then raise exception 'This village is full.'; end if;

  insert into ev_gifts(slug, sender, message, emoji, ip_hash)
  values (p_slug, left(trim(coalesce(p_sender,'')),40), trim(p_message),
          case when p_emoji in ('🎁','⭐','❤️','❄️','🍪','🧸') then p_emoji else '🎁' end, v_ip);
  return true;
end $$;

-- Host actions. p_action: 'open', 'close', 'delete_gift', 'delete_village'
create or replace function public.ev_host(p_slug text, p_key text, p_action text, p_gift uuid default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from ev_villages where slug = p_slug and key_hash = ev_hash(p_key))
    then raise exception 'Only the host can do that.'; end if;
  if p_action in ('open','close') then
    update ev_villages set accepting = (p_action = 'open') where slug = p_slug;
  elsif p_action = 'delete_gift' then
    delete from ev_gifts where id = p_gift and slug = p_slug;
  elsif p_action = 'delete_village' then
    delete from ev_villages where slug = p_slug;
  else raise exception 'Unknown action.';
  end if;
  return true;
end $$;

revoke all on function public.ev_create(text,text,text,text,text,text,text) from public;
revoke all on function public.ev_get(text,text)            from public;
revoke all on function public.ev_send(text,text,text,text) from public;
revoke all on function public.ev_host(text,text,text,uuid) from public;
grant execute on function public.ev_create(text,text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.ev_get(text,text)            to anon, authenticated;
grant execute on function public.ev_send(text,text,text,text) to anon, authenticated;
grant execute on function public.ev_host(text,text,text,uuid) to anon, authenticated;
