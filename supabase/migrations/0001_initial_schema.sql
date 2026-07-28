-- family-sync initial schema
-- See PRD.md section 18 for the table overview this implements.

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================================================================
-- households
-- =========================================================================
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/Chicago',
  -- Kiosk write-protection settings (PRD section 5/10). Stored as salted
  -- hashes; hashing happens server-side in an Edge Function, never in the
  -- frontend.
  kiosk_pin_hash text,
  admin_pin_hash text,
  kiosk_write_protection text not null default 'none'
    check (kiosk_write_protection in ('none', 'household_pin', 'admin_pin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger households_set_updated_at
  before update on public.households
  for each row execute function public.set_updated_at();

-- =========================================================================
-- profiles
-- =========================================================================
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  display_name text not null,
  profile_type text not null check (profile_type in ('family_member', 'pet')),
  avatar_url text,
  avatar_fallback_type text not null default 'initials'
    check (avatar_fallback_type in ('image', 'emoji', 'initials')),
  avatar_emoji text,
  initials text,
  color text not null default '#38bdf8',
  sort_order int not null default 0,
  is_admin boolean not null default false,
  can_log_pet_care boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_household_id_idx on public.profiles(household_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- =========================================================================
-- user_profiles
-- Maps a Supabase Auth user (a family member's login, or a kiosk's
-- anonymous session) to a household profile and a role.
-- household_id is denormalized from profiles.household_id for fast RLS
-- checks and is kept in sync by trigger.
-- =========================================================================
create table public.user_profiles (
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  role text not null check (role in ('admin', 'family_member', 'kiosk')),
  created_at timestamptz not null default now(),
  primary key (user_id, profile_id)
);

create index user_profiles_household_id_idx on public.user_profiles(household_id);
create index user_profiles_user_id_idx on public.user_profiles(user_id);

create or replace function public.user_profiles_sync_household_id()
returns trigger
language plpgsql
as $$
begin
  select household_id into new.household_id
  from public.profiles
  where id = new.profile_id;
  return new;
end;
$$;

create trigger user_profiles_set_household_id
  before insert or update of profile_id on public.user_profiles
  for each row execute function public.user_profiles_sync_household_id();

-- =========================================================================
-- calendars
-- =========================================================================
create table public.calendars (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  google_calendar_id text,
  display_name text not null,
  calendar_type text not null check (calendar_type in ('family', 'individual', 'pet', 'project')),
  color text not null default '#38bdf8',
  can_read boolean not null default true,
  can_write boolean not null default false,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index calendars_household_id_idx on public.calendars(household_id);
create index calendars_profile_id_idx on public.calendars(profile_id);

create trigger calendars_set_updated_at
  before update on public.calendars
  for each row execute function public.set_updated_at();

-- =========================================================================
-- events_cache (display cache of Google Calendar events; written by Edge
-- Functions using the service role key, read by clients)
-- =========================================================================
create table public.events_cache (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  google_event_id text not null,
  title text not null,
  description text,
  location text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  timezone text not null default 'America/Chicago',
  is_all_day boolean not null default false,
  status text not null default 'confirmed' check (status in ('confirmed', 'tentative', 'cancelled')),
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, calendar_id, google_event_id)
);

create index events_cache_household_id_idx on public.events_cache(household_id);
create index events_cache_start_time_idx on public.events_cache(household_id, start_time);

create trigger events_cache_set_updated_at
  before update on public.events_cache
  for each row execute function public.set_updated_at();

-- =========================================================================
-- app_events (events created inside family-sync)
-- =========================================================================
create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  description text,
  location text,
  activity_type text not null check (activity_type in ('family', 'individual', 'pet', 'project')),
  assigned_profile_ids uuid[] not null default '{}',
  target_calendar_id uuid references public.calendars(id) on delete set null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  timezone text not null default 'America/Chicago',
  created_by_profile_id uuid not null references public.profiles(id),
  source text not null check (source in ('kiosk', 'mobile', 'project', 'admin')),
  sync_status text not null default 'draft' check (sync_status in ('draft', 'pending', 'synced', 'failed')),
  google_event_id text,
  last_sync_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index app_events_household_id_idx on public.app_events(household_id);
create index app_events_start_time_idx on public.app_events(household_id, start_time);
create index app_events_sync_status_idx on public.app_events(household_id, sync_status);

create trigger app_events_set_updated_at
  before update on public.app_events
  for each row execute function public.set_updated_at();

-- =========================================================================
-- pet_tasks (task definitions, e.g. "Daily Pill", "Walk")
-- =========================================================================
create table public.pet_tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  pet_profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  task_type text not null check (task_type in ('medication', 'food', 'walk', 'note', 'other')),
  frequency text not null check (frequency in ('daily_once', 'daily_multiple', 'as_needed')),
  reset_time time not null default '00:00',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pet_tasks_household_id_idx on public.pet_tasks(household_id);
create index pet_tasks_pet_profile_id_idx on public.pet_tasks(pet_profile_id);

create trigger pet_tasks_set_updated_at
  before update on public.pet_tasks
  for each row execute function public.set_updated_at();

-- =========================================================================
-- pet_task_logs
-- task_frequency is a denormalized snapshot of pet_tasks.frequency at the
-- time of logging, populated by trigger. It exists so the partial unique
-- index below (which enforces "no double logging" at the database level per
-- PRD section 13) can be scoped to daily_once tasks only -- Postgres partial
-- index predicates can't reference other tables' columns directly.
-- =========================================================================
create table public.pet_task_logs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  pet_task_id uuid not null references public.pet_tasks(id) on delete cascade,
  task_frequency text not null check (task_frequency in ('daily_once', 'daily_multiple', 'as_needed')),
  performed_by_profile_id uuid not null references public.profiles(id),
  performed_at timestamptz not null default now(),
  household_date date not null,
  note text,
  undone_at timestamptz,
  undone_by_profile_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index pet_task_logs_household_id_idx on public.pet_task_logs(household_id);
create index pet_task_logs_pet_task_id_idx on public.pet_task_logs(pet_task_id, household_date);

-- Enforces: for daily_once tasks, only one active (not-undone) log per
-- calendar day. This is the database-level guard required by PRD section 13.
create unique index pet_task_logs_daily_once_uidx
  on public.pet_task_logs (pet_task_id, household_date)
  where undone_at is null and task_frequency = 'daily_once';

create or replace function public.pet_task_logs_before_insert()
returns trigger
language plpgsql
as $$
begin
  if new.task_frequency is null then
    select frequency into new.task_frequency
    from public.pet_tasks
    where id = new.pet_task_id;
  end if;
  return new;
end;
$$;

create trigger pet_task_logs_set_frequency
  before insert on public.pet_task_logs
  for each row execute function public.pet_task_logs_before_insert();

-- =========================================================================
-- grocery_items
-- =========================================================================
create table public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  item_name text not null,
  quantity text,
  category text,
  notes text,
  status text not null default 'open' check (status in ('open', 'purchased', 'deleted')),
  added_by_profile_id uuid not null references public.profiles(id),
  checked_by_profile_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  checked_at timestamptz,
  deleted_at timestamptz
);

create index grocery_items_household_id_idx on public.grocery_items(household_id, status);
-- Speeds up case-insensitive duplicate-name lookups among open items.
create index grocery_items_name_lookup_idx
  on public.grocery_items (household_id, lower(trim(item_name)))
  where status = 'open';

create trigger grocery_items_set_updated_at
  before update on public.grocery_items
  for each row execute function public.set_updated_at();

-- =========================================================================
-- projects
-- =========================================================================
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  description text,
  owner_profile_id uuid references public.profiles(id),
  start_date date,
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_by_profile_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index projects_household_id_idx on public.projects(household_id, status);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- =========================================================================
-- project_tasks
-- =========================================================================
create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  assigned_to_profile_id uuid references public.profiles(id),
  status text not null default 'todo' check (status in ('todo', 'scheduled', 'in_progress', 'done', 'cancelled')),
  due_date date,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  target_calendar_id uuid references public.calendars(id) on delete set null,
  calendar_visibility text not null default 'app_only'
    check (calendar_visibility in ('none', 'app_only', 'sync_to_google')),
  linked_app_event_id uuid references public.app_events(id) on delete set null,
  linked_google_event_id text,
  created_by_profile_id uuid not null references public.profiles(id),
  completed_by_profile_id uuid references public.profiles(id),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index project_tasks_household_id_idx on public.project_tasks(household_id);
create index project_tasks_project_id_idx on public.project_tasks(project_id);
create index project_tasks_scheduled_idx on public.project_tasks(household_id, scheduled_start);

create trigger project_tasks_set_updated_at
  before update on public.project_tasks
  for each row execute function public.set_updated_at();

-- =========================================================================
-- offline_mutation_log
-- =========================================================================
create table public.offline_mutation_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  profile_id uuid references public.profiles(id),
  mutation_type text not null,
  payload jsonb not null,
  status text not null default 'queued' check (status in ('queued', 'processed', 'failed', 'conflict')),
  error_message text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index offline_mutation_log_household_id_idx on public.offline_mutation_log(household_id, status);
