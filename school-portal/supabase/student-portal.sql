-- Add the student self-service profile lookup to an existing portal project.
create or replace function public.get_student_profile(p_student_id text, p_access_code text)
returns table(student_id text, name text, surname text, address text, phone text, gender text, class_level text, status text)
language sql stable security definer
set search_path = ''
as $$
  select s.student_id, s.name, s.surname, s.address, s.phone, s.gender, s.class_level, s.status
  from public.students s
  where upper(s.student_id) = upper(btrim(p_student_id))
    and s.status = 'Active'
    and s.access_code_hash = extensions.crypt(upper(btrim(p_access_code)), s.access_code_hash)
  limit 1;
$$;
revoke all on function public.get_student_profile(text,text) from public;
grant execute on function public.get_student_profile(text,text) to anon, authenticated;
