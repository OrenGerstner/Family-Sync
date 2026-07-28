-- family-sync RLS policies (PRD.md section 19).
-- Core rule: users (family members and kiosk sessions alike) may only
-- access data belonging to their own household. Admin-only tables/actions
-- are gated by role. The kiosk role is never treated as an unrestricted
-- admin.
--
-- Household creation itself (and the very first admin user_profiles
-- mapping) happens through the `bootstrap-household` Edge Function using
-- the service role key, not through client-side inserts -- there is no
-- policy that lets an authenticated user create a household directly,
-- since RLS is row-scoped and can't cleanly express "only if I don't
-- already belong to one" as a client-side insert policy.

create or replace function public.is_household_member(hh_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where user_id = auth.uid() and household_id = hh_id
  );
$$;

create or replace function public.is_household_admin(hh_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where user_id = auth.uid() and household_id = hh_id and role = 'admin'
  );
$$;

create or replace function public.is_household_kiosk(hh_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where user_id = auth.uid() and household_id = hh_id and role = 'kiosk'
  );
$$;

-- =========================================================================
-- households
-- =========================================================================
alter table public.households enable row level security;

create policy households_select on public.households
  for select using (public.is_household_member(id));

create policy households_update on public.households
  for update using (public.is_household_admin(id));

-- No insert/delete policy: only the bootstrap Edge Function (service role)
-- creates or removes households.

-- =========================================================================
-- profiles
-- =========================================================================
alter table public.profiles enable row level security;

create policy profiles_select on public.profiles
  for select using (public.is_household_member(household_id));

create policy profiles_insert on public.profiles
  for insert with check (public.is_household_admin(household_id));

create policy profiles_update on public.profiles
  for update using (public.is_household_admin(household_id));

create policy profiles_delete on public.profiles
  for delete using (public.is_household_admin(household_id));

-- =========================================================================
-- user_profiles
-- =========================================================================
alter table public.user_profiles enable row level security;

create policy user_profiles_select on public.user_profiles
  for select using (
    user_id = auth.uid() or public.is_household_admin(household_id)
  );

create policy user_profiles_insert on public.user_profiles
  for insert with check (public.is_household_admin(household_id));

create policy user_profiles_update on public.user_profiles
  for update using (public.is_household_admin(household_id));

create policy user_profiles_delete on public.user_profiles
  for delete using (public.is_household_admin(household_id));

-- =========================================================================
-- calendars (admin-managed; readable by all household members)
-- =========================================================================
alter table public.calendars enable row level security;

create policy calendars_select on public.calendars
  for select using (public.is_household_member(household_id));

create policy calendars_insert on public.calendars
  for insert with check (public.is_household_admin(household_id));

create policy calendars_update on public.calendars
  for update using (public.is_household_admin(household_id));

create policy calendars_delete on public.calendars
  for delete using (public.is_household_admin(household_id));

-- =========================================================================
-- events_cache (read-only for clients; only Edge Functions using the
-- service role -- which bypasses RLS -- may write to it)
-- =========================================================================
alter table public.events_cache enable row level security;

create policy events_cache_select on public.events_cache
  for select using (public.is_household_member(household_id));

-- =========================================================================
-- app_events
-- =========================================================================
alter table public.app_events enable row level security;

create policy app_events_select on public.app_events
  for select using (public.is_household_member(household_id));

create policy app_events_insert on public.app_events
  for insert with check (public.is_household_member(household_id));

create policy app_events_update on public.app_events
  for update using (public.is_household_member(household_id));

create policy app_events_delete on public.app_events
  for delete using (public.is_household_member(household_id));

-- =========================================================================
-- pet_tasks (admin-configured task definitions; readable by all)
-- =========================================================================
alter table public.pet_tasks enable row level security;

create policy pet_tasks_select on public.pet_tasks
  for select using (public.is_household_member(household_id));

create policy pet_tasks_insert on public.pet_tasks
  for insert with check (public.is_household_admin(household_id));

create policy pet_tasks_update on public.pet_tasks
  for update using (public.is_household_admin(household_id));

create policy pet_tasks_delete on public.pet_tasks
  for delete using (public.is_household_admin(household_id));

-- =========================================================================
-- pet_task_logs (append-only from the client; "undo" is an update)
-- =========================================================================
alter table public.pet_task_logs enable row level security;

create policy pet_task_logs_select on public.pet_task_logs
  for select using (public.is_household_member(household_id));

create policy pet_task_logs_insert on public.pet_task_logs
  for insert with check (public.is_household_member(household_id));

create policy pet_task_logs_update on public.pet_task_logs
  for update using (public.is_household_member(household_id));

-- No delete policy: logs are never deleted (PRD section 13).

-- =========================================================================
-- grocery_items
-- =========================================================================
alter table public.grocery_items enable row level security;

create policy grocery_items_select on public.grocery_items
  for select using (public.is_household_member(household_id));

create policy grocery_items_insert on public.grocery_items
  for insert with check (public.is_household_member(household_id));

create policy grocery_items_update on public.grocery_items
  for update using (public.is_household_member(household_id));

create policy grocery_items_delete on public.grocery_items
  for delete using (public.is_household_member(household_id));

-- =========================================================================
-- projects
-- =========================================================================
alter table public.projects enable row level security;

create policy projects_select on public.projects
  for select using (public.is_household_member(household_id));

create policy projects_insert on public.projects
  for insert with check (public.is_household_member(household_id));

create policy projects_update on public.projects
  for update using (public.is_household_member(household_id));

create policy projects_delete on public.projects
  for delete using (public.is_household_member(household_id));

-- =========================================================================
-- project_tasks
-- =========================================================================
alter table public.project_tasks enable row level security;

create policy project_tasks_select on public.project_tasks
  for select using (public.is_household_member(household_id));

create policy project_tasks_insert on public.project_tasks
  for insert with check (public.is_household_member(household_id));

create policy project_tasks_update on public.project_tasks
  for update using (public.is_household_member(household_id));

create policy project_tasks_delete on public.project_tasks
  for delete using (public.is_household_member(household_id));

-- =========================================================================
-- offline_mutation_log
-- =========================================================================
alter table public.offline_mutation_log enable row level security;

create policy offline_mutation_log_select on public.offline_mutation_log
  for select using (public.is_household_member(household_id));

create policy offline_mutation_log_insert on public.offline_mutation_log
  for insert with check (public.is_household_member(household_id));

create policy offline_mutation_log_update on public.offline_mutation_log
  for update using (public.is_household_member(household_id));
