-- Evergreen Studio trees and wrapped gifts. Run AFTER supabase.sql. Safe to run more than once.
-- It only adds things. Sealed letters are still handled by the original ev_get.

-- ---------- the village tree: only the host saves it, anyone with the village link can look ----------
create table if not exists public.ev_personal_trees (
  slug text primary key references public.ev_villages(slug) on delete cascade,
  owner_hash text not null,
  share_hash text not null default '',
  tree jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.ev_personal_trees enable row level security;
revoke all on public.ev_personal_trees from anon, authenticated;
drop function if exists public.ev_tree_get(text,text,text);

create or replace function public.ev_tree_save(p_slug text,p_owner_key text,p_tree jsonb)
returns text language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from ev_villages where slug=p_slug and key_hash=ev_hash(p_owner_key))
    then raise exception 'Only the host can save the village tree.'; end if;
  if jsonb_typeof(p_tree) is distinct from 'object' or length(p_tree::text)>600000
    then raise exception 'Tree design is too large or invalid.'; end if;
  insert into ev_personal_trees(slug,owner_hash,tree) values(p_slug,ev_hash(p_owner_key),p_tree)
    on conflict(slug) do update set tree=excluded.tree, owner_hash=excluded.owner_hash, updated_at=now();
  return 'saved';
end $$;

create or replace function public.ev_tree_view(p_slug text) returns jsonb
language sql security definer set search_path=public as $$
  select tree from ev_personal_trees where slug=p_slug
$$;

-- ---------- wrapping paper for gifts ----------
alter table public.ev_gifts add column if not exists wrap jsonb;

create or replace function public.ev_send_gift(p_slug text,p_sender text,p_message text,p_wrap jsonb)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if p_wrap is not null and (jsonb_typeof(p_wrap) is distinct from 'object' or length(p_wrap::text)>200)
    then raise exception 'That wrapping could not be used.'; end if;
  perform ev_send(p_slug,p_sender,p_message,'🎁');   -- same checks and spam limits as a letter
  update ev_gifts set wrap=p_wrap where slug=p_slug and created_at=now();
  return true;
end $$;

create or replace function public.ev_gift_wraps(p_slug text) returns jsonb
language sql security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(id, wrap), '{}'::jsonb) from ev_gifts where slug=p_slug and wrap is not null
$$;

revoke all on function public.ev_tree_save(text,text,jsonb) from public;
revoke all on function public.ev_tree_view(text) from public;
revoke all on function public.ev_send_gift(text,text,text,jsonb) from public;
revoke all on function public.ev_gift_wraps(text) from public;
grant execute on function public.ev_tree_save(text,text,jsonb) to anon,authenticated;
grant execute on function public.ev_tree_view(text) to anon,authenticated;
grant execute on function public.ev_send_gift(text,text,text,jsonb) to anon,authenticated;
grant execute on function public.ev_gift_wraps(text) to anon,authenticated;
