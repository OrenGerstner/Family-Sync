-- Pet activities must sync to both the pet's own calendar AND a human's
-- calendar (Luna can't drive herself to the vet) -- so app_events needs a
-- second, independent calendar-sync slot alongside the existing primary
-- one (target_calendar_id / google_event_id / sync_status / last_sync_error).
alter table public.app_events
  add column secondary_calendar_id uuid references public.calendars(id) on delete set null,
  add column secondary_google_event_id text,
  add column secondary_sync_status text check (secondary_sync_status in ('draft', 'pending', 'synced', 'failed')),
  add column secondary_last_sync_error text;
