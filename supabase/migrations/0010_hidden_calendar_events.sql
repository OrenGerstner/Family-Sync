-- Lets household members mute individual events (or every event sharing a
-- title) from a read-only synced reference calendar -- e.g. a Middle School
-- assembly on a shared school calendar that also carries High School events.
-- Deliberately scoped to a single calendar per row so hiding "Assembly" on
-- one calendar never affects an unrelated event of the same name elsewhere.
create table public.hidden_calendar_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  match_type text not null check (match_type in ('event', 'title')),
  google_event_id text,
  title text,
  hidden_by_profile_id uuid not null references public.profiles(id),
  hidden_at timestamptz not null default now(),
  constraint hidden_calendar_events_match_shape check (
    (match_type = 'event' and google_event_id is not null and title is null)
    or (match_type = 'title' and title is not null and google_event_id is null)
  )
);

create index hidden_calendar_events_household_id_idx on public.hidden_calendar_events(household_id);
create index hidden_calendar_events_calendar_id_idx on public.hidden_calendar_events(calendar_id);
-- Speeds up (and de-dupes) per-occurrence hide lookups/inserts.
create unique index hidden_calendar_events_event_uidx
  on public.hidden_calendar_events (calendar_id, google_event_id)
  where match_type = 'event';
-- Speeds up (and de-dupes) per-title hide lookups/inserts. Title matching is
-- case/whitespace-insensitive so "Assembly " and "assembly" collapse to one
-- rule.
create unique index hidden_calendar_events_title_uidx
  on public.hidden_calendar_events (calendar_id, lower(trim(title)))
  where match_type = 'title';

alter table public.hidden_calendar_events enable row level security;

create policy hidden_calendar_events_select on public.hidden_calendar_events
  for select using (public.is_household_member(household_id));

create policy hidden_calendar_events_insert on public.hidden_calendar_events
  for insert with check (public.is_household_member(household_id));

create policy hidden_calendar_events_delete on public.hidden_calendar_events
  for delete using (public.is_household_member(household_id));

alter publication supabase_realtime add table public.hidden_calendar_events;
