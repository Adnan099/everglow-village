-- OPTIONAL. Caps each village at 30 new letters per minute, whatever address they claim to come from.
-- Run AFTER supabase.sql. Trade-off: during a flood, real friends must also wait a minute.
-- To undo:  drop trigger ev_gift_burst on public.ev_gifts; drop function public.ev_gift_burst();
create or replace function public.ev_gift_burst() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from ev_gifts where slug = new.slug and created_at > now() - interval '1 minute') >= 30
    then raise exception 'The post office is very busy. Please try again in a minute.'; end if;
  return new;
end $$;
drop trigger if exists ev_gift_burst on public.ev_gifts;
create trigger ev_gift_burst before insert on public.ev_gifts for each row execute function public.ev_gift_burst();
