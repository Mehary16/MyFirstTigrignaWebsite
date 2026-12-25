-- Run in Supabase SQL Editor to see whether Kahoot tables exist and refresh the API schema cache.

select
  to_regclass('public.kahoot_live_sessions') is not null as kahoot_live_sessions_exists,
  to_regclass('public.kahoot_live_players') is not null as kahoot_live_players_exists,
  to_regclass('public.kahoot_live_answers') is not null as kahoot_live_answers_exists,
  to_regclass('public.kahoot_session_questions') is not null as kahoot_session_questions_exists;

-- If any column is false: run supabase/FIX_KAHOOT_LIVE.sql, then run this file again.
-- If all true but the website still errors: run the notify below, wait ~10s, hard-refresh the site.

notify pgrst, 'reload schema';