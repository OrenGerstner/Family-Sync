-- Storage bucket for profile avatars (PRD section 2).
-- Path convention: profile-avatars/{household_id}/{profile_id}.webp
-- Public bucket: avatar images are low-sensitivity and this avoids needing
-- signed URL refresh logic in the frontend.

insert into storage.buckets (id, name, public)
values ('profile-avatars', 'profile-avatars', true)
on conflict (id) do nothing;

create policy "profile_avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'profile-avatars');

create policy "profile_avatars_admin_write"
  on storage.objects for insert
  with check (
    bucket_id = 'profile-avatars'
    and public.is_household_admin(((storage.foldername(name))[1])::uuid)
  );

create policy "profile_avatars_admin_update"
  on storage.objects for update
  using (
    bucket_id = 'profile-avatars'
    and public.is_household_admin(((storage.foldername(name))[1])::uuid)
  );

create policy "profile_avatars_admin_delete"
  on storage.objects for delete
  using (
    bucket_id = 'profile-avatars'
    and public.is_household_admin(((storage.foldername(name))[1])::uuid)
  );
