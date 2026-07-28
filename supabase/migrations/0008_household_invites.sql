-- Restricts household membership to a known allow-list of emails, each
-- mapped to a specific existing profile. Before this, bootstrap-household
-- would let ANY authenticated stranger either claim an empty household or
-- spin up their own brand-new one -- never exposing this household's data,
-- but leaving public sign-up wide open with no real gatekeeping. Now
-- bootstrap-household (rewritten alongside this migration) only ever links
-- a caller whose email appears here; anyone else is rejected outright.
--
-- No RLS policies are defined below, which (with RLS enabled) denies all
-- client access by default -- only the service-role bootstrap-household
-- Edge Function can read this table.
create table public.household_invites (
  email text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin', 'family_member', 'kiosk')),
  created_at timestamptz not null default now()
);

alter table public.household_invites enable row level security;

insert into public.household_invites (email, household_id, profile_id, role)
select 'oren.gerstner@gmail.com', p.household_id, p.id, 'admin'
from public.profiles p where p.display_name = 'Oren'
union all
select 'oritchg@gmail.com', p.household_id, p.id, 'family_member'
from public.profiles p where p.display_name = 'Orit'
union all
select 'nitzang2000@gmail.com', p.household_id, p.id, 'family_member'
from public.profiles p where p.display_name = 'Nitzan'
union all
select 'renibari@gmail.com', p.household_id, p.id, 'kiosk'
from public.profiles p where p.display_name = 'Oren';
