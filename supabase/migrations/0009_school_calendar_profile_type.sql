-- Lets a read-only "reference calendar" (e.g. a kid's school calendar) be
-- represented as a profile, so it reuses the existing per-profile column
-- and toggle-pill rendering in ParallelCalendar / MobileScheduleSection
-- instead of needing a bespoke non-profile column type.
alter table public.profiles drop constraint profiles_profile_type_check;
alter table public.profiles add constraint profiles_profile_type_check
  check (profile_type in ('family_member', 'pet', 'reference'));
