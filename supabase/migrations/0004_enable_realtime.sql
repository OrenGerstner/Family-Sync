-- Enable Supabase Realtime for the tables listed in PRD.md section 16.
alter publication supabase_realtime add table public.pet_task_logs;
alter publication supabase_realtime add table public.grocery_items;
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.project_tasks;
alter publication supabase_realtime add table public.app_events;
alter publication supabase_realtime add table public.events_cache;
