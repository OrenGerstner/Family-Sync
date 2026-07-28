alter table public.households add column last_synced_at timestamptz;

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Runs sync-google-calendars every 30 minutes (widened from PRD section
-- 11's suggested 10-15 minutes per household preference). The apikey
-- header is the project's anon key, which is safe to embed (it's the same
-- value shipped in the frontend bundle).
select cron.schedule(
  'sync-google-calendars-job',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := 'https://bwlszijkyhpvwcyijwys.supabase.co/functions/v1/sync-google-calendars',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ3bHN6aWpreWhwdndjeWlqd3lzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMwMjU1MTMsImV4cCI6MjA5ODYwMTUxM30.GFPypUGaNsdL_c7DBWFS_2z8CGBhF0cRq8O7OCG8dPs'),
    body := '{}'::jsonb
  );
  $$
);
