-- Everglow Village V11 add-on: persistent snowman damage.
-- Run once AFTER the existing V10 SQL has been installed.
-- This is additive: it preserves all existing villages and snowmen.
begin;

alter table public.ev_snowmen
  add column if not exists hp integer not null default 3;

-- Keep old rows and any unexpected values safe.
update public.ev_snowmen set hp = greatest(0, least(3, coalesce(hp, 3)))
where hp is null or hp < 0 or hp > 3;

create or replace function public.ev_snow_list(p_slug text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', id, 'x', x, 'y', y, 'design', design, 'hp', hp)
      order by created_at
    ), '[]'::jsonb
  )
  from public.ev_snowmen
  where slug = p_slug;
$$;

create or replace function public.ev_snow_damage(p_slug text, p_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hp integer;
  v_actor text;
begin
  update public.ev_snowmen
     set hp = greatest(0, hp - 1)
   where slug = p_slug
     and id = p_id
     and hp > 0
  returning hp, creator_name into v_hp, v_actor;

  if not found then
    select hp into v_hp
      from public.ev_snowmen
     where slug = p_slug and id = p_id;
    if not found then raise exception 'That snowman no longer exists.'; end if;
    return v_hp;
  end if;

  insert into public.ev_activity(slug, actor, action, target)
  values (p_slug, coalesce(nullif(v_actor, ''), 'A visitor'), 'snowman damaged', p_id);

  return v_hp;
end;
$$;

revoke all on function public.ev_snow_damage(text, uuid) from public;
grant execute on function public.ev_snow_damage(text, uuid) to anon, authenticated;

commit;
