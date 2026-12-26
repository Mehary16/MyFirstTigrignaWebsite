-- Homework bucket: private + RLS (run once in Supabase SQL Editor after backup).
-- Replaces world-readable "student submissions public read" policy.

update storage.buckets
set public = false
where id = 'student-submissions';

insert into storage.buckets (id, name, public, file_size_limit)
values ('student-submissions', 'student-submissions', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "student submissions public read" on storage.objects;

drop policy if exists "student submissions read own" on storage.objects;
create policy "student submissions read own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "student submissions read teacher" on storage.objects;
create policy "student submissions read teacher"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-submissions'
    and exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Teacher'
    )
  );

drop policy if exists "student submissions read linked parent" on storage.objects;
create policy "student submissions read linked parent"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-submissions'
    and public.is_parent_of_student(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "student submissions delete own" on storage.objects;
create policy "student submissions delete own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'student-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

notify pgrst, 'reload schema';