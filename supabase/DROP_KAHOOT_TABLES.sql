-- Optional: remove live Kahoot tables from Supabase (app no longer uses them; use kahoot.com instead).
-- Run in SQL Editor only if you previously ran FIX_KAHOOT_LIVE.sql / RUN_KAHOOT_SETUP.sql.

drop table if exists public.kahoot_live_answers cascade;
drop table if exists public.kahoot_live_players cascade;
drop table if exists public.kahoot_session_questions cascade;
drop table if exists public.kahoot_live_sessions cascade;

notify pgrst, 'reload schema';