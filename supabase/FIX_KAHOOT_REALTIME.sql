-- Enable Supabase Realtime for live Kahoot tables.
-- REQUIRED FIRST: run supabase/FIX_KAHOOT_LIVE.sql and confirm kahoot_live_sessions exists in Table Editor.
-- Safe to re-run after tables exist.

do $$
begin
  if to_regclass('public.kahoot_live_sessions') is not null then
    alter publication supabase_realtime add table public.kahoot_live_sessions;
  else
    raise exception 'Missing public.kahoot_live_sessions. Run supabase/FIX_KAHOOT_LIVE.sql first, then run this script again.';
  end if;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  if to_regclass('public.kahoot_live_players') is not null then
    alter publication supabase_realtime add table public.kahoot_live_players;
  end if;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  if to_regclass('public.kahoot_live_answers') is not null then
    alter publication supabase_realtime add table public.kahoot_live_answers;
  end if;
exception
  when duplicate_object then null;
end $$;