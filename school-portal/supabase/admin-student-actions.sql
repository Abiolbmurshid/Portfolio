-- Allow school admins to edit and delete student records safely.
grant delete on table public.students to authenticated;

drop policy if exists "School admins can delete students" on public.students;
create policy "School admins can delete students" on public.students
  for delete to authenticated using ((select public.is_school_admin()));

drop policy if exists "School admins can delete passport images" on storage.objects;
create policy "School admins can delete passport images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'student-passports' and (select public.is_school_admin()));

create or replace function public.admin_delete_student(p_student_uuid uuid)
returns table(passport_path text)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_passport_path text;
begin
  if not (select public.is_school_admin()) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;

  delete from public.students as s
  where s.id = p_student_uuid
  returning s.passport_path into v_passport_path;

  if not found then
    raise exception 'Student not found.' using errcode = 'P0002';
  end if;

  return query select v_passport_path;
end;
$$;
revoke all on function public.admin_delete_student(uuid) from public;
grant execute on function public.admin_delete_student(uuid) to authenticated;
