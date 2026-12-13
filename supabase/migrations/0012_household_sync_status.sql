-- Records the outcome of the most recent Google Calendar sync attempt so
-- the kiosk can show a failure instead of a misleading "Synced".
--
-- last_synced_at keeps its meaning as the time of the last *fully
-- successful* sync; these columns describe the latest attempt, whether it
-- succeeded or not.
alter table public.households
  add column last_sync_attempt_at timestamptz,
  add column last_sync_status text check (last_sync_status in ('ok', 'failed')),
  add column last_sync_error text;
