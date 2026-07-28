-- Fixes flagged by the Supabase security advisor after 0001/0002.

-- Pin search_path on trigger functions so they can't be hijacked by a
-- session-local search_path change.
alter function public.set_updated_at() set search_path = public, pg_temp;
alter function public.user_profiles_sync_household_id() set search_path = public, pg_temp;
alter function public.pet_task_logs_before_insert() set search_path = public, pg_temp;

-- The is_household_* helpers are SECURITY DEFINER so RLS policies can check
-- membership without recursing through user_profiles' own RLS. They should
-- only be invocable as part of policy evaluation for signed-in users (which
-- includes kiosk sessions, since kiosk uses Supabase anonymous auth and is
-- still the `authenticated` role) -- not directly callable by fully
-- unauthenticated `anon` requests via RPC.
revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.is_household_admin(uuid) from public, anon;
revoke execute on function public.is_household_kiosk(uuid) from public, anon;

grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_admin(uuid) to authenticated;
grant execute on function public.is_household_kiosk(uuid) to authenticated;
