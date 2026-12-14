-- Run in Supabase Dashboard → SQL Editor for an existing portal. Safe to rerun.
-- Adds separate teacher sign-in and read-only access to each teacher's assigned class.

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text,
  class_level text not null check (class_level in ('JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3')),
  created_at timestamptz not null default now()
);

alter table public.teachers add column if not exists email text;
create unique index if not exists teachers_email_unique
  on public.teachers (lower(email)) where email is not null;

alter table public.teachers enable row level security;
revoke all on table public.teachers from anon, authenticated;
grant select, insert, update, delete on table public.teachers to authenticated;

drop policy if exists "School admins can manage teachers" on public.teachers;
create policy "School admins can manage teachers" on public.teachers
  for all to authenticated
  using ((select public.is_school_admin()))
  with check ((select public.is_school_admin()));

drop policy if exists "Teachers can read their own assignment" on public.teachers;
create policy "Teachers can read their own assignment" on public.teachers
  for select to authenticated
  using (lower(email) = lower((select auth.jwt() ->> 'email')));

drop policy if exists "Teachers can read students in assigned class" on public.students;
create policy "Teachers can read students in assigned class" on public.students
  for select to authenticated
  using (exists (
    select 1 from public.teachers t
    where lower(t.email) = lower((select auth.jwt() ->> 'email'))
      and t.class_level = students.class_level
  ));

-- Teachers can only read roster columns. Admins use a protected function for full profiles.
revoke select on table public.students from authenticated;
grant select (id, student_id, name, surname, class_level, status, created_at)
  on table public.students to authenticated;

create or replace function public.admin_list_students()
returns table (
  id uuid, student_id text, name text, surname text, address text, phone text,
  guardian_phone text, gender text, class_level text, status text,
  passport_path text, created_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not (select public.is_school_admin()) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  return query
    select s.id, s.student_id, s.name, s.surname, s.address, s.phone,
      s.guardian_phone, s.gender, s.class_level, s.status, s.passport_path, s.created_at
    from public.students s
    order by s.created_at desc;
end;
$$;
revoke all on function public.admin_list_students() from public;
grant execute on function public.admin_list_students() to authenticated;
