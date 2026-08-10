-- Lets an 'event' (single-occurrence) hide also carry the event's title, so
-- Admin's "Unhide" list can show which event was hidden -- title here is
-- purely informational and never used for matching (that's still keyed
-- solely on google_event_id for this match_type).
alter table public.hidden_calendar_events drop constraint hidden_calendar_events_match_shape;
alter table public.hidden_calendar_events add constraint hidden_calendar_events_match_shape
  check (
    (match_type = 'event' and google_event_id is not null)
    or (match_type = 'title' and title is not null and google_event_id is null)
  );
