-- Northstar Academy portal schema
-- Run once in Supabase Dashboard → SQL Editor.
-- The browser uses only the publishable key. Table access is protected with RLS;
-- public student actions are limited to the functions below.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique,
  name text not null check (char_length(name) between 1 and 80),
  surname text not null check (char_length(surname) between 1 and 80),
  address text not null check (char_length(btrim(address)) between 5 and 240),
  phone text not null check (char_length(phone) between 1 and 30 and phone ~ '^\+?[0-9 ().-]+$' and length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15),
  guardian_phone text not null check (char_length(guardian_phone) between 1 and 30 and guardian_phone ~ '^\+?[0-9 ().-]+$' and length(regexp_replace(guardian_phone, '[^0-9]', '', 'g')) between 7 and 15),
  gender text not null check (gender in ('Female', 'Male', 'Prefer not to say')),
  class_level text not null check (class_level in ('JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3')),
  passport_path text not null unique,
  password_hash text not null,
  access_code_hash text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text,
  class_level text not null check (class_level in ('JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3')),
  created_at timestamptz not null default now()
);
create unique index if not exists teachers_email_unique
  on public.teachers (lower(email)) where email is not null;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  topic text not null check (topic in ('Admissions', 'Student support', 'Teacher support', 'General question')),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  status text not null default 'New' check (status in ('New', 'Read')),
  created_at timestamptz not null default now()
);

-- Private Storage bucket: students may upload a passport into the incoming folder;
-- only an authenticated school admin can read stored passport images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-passports', 'student-passports', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 4194304,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create or replace function public.is_school_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_school_admin() from public;
grant execute on function public.is_school_admin() to authenticated;

alter table public.admins enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.contact_messages enable row level security;
revoke all on table public.admins, public.students, public.teachers, public.contact_messages from anon, authenticated;
grant select on table public.admins to authenticated;
grant update, delete on table public.students to authenticated;
grant select (id, student_id, name, surname, class_level, status, created_at)
  on table public.students to authenticated;
grant select, insert, update, delete on table public.teachers to authenticated;
grant select, update, delete on table public.contact_messages to authenticated;

drop policy if exists "Admins can read their own membership" on public.admins;
create policy "Admins can read their own membership" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "School admins can read students" on public.students;
create policy "School admins can read students" on public.students
  for select to authenticated using ((select public.is_school_admin()));
drop policy if exists "School admins can update students" on public.students;
create policy "School admins can update students" on public.students
  for update to authenticated using ((select public.is_school_admin()))
  with check ((select public.is_school_admin()));
drop policy if exists "School admins can delete students" on public.students;
create policy "School admins can delete students" on public.students
  for delete to authenticated using ((select public.is_school_admin()));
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
drop policy if exists "School admins can manage contact messages" on public.contact_messages;
create policy "School admins can manage contact messages" on public.contact_messages
  for all to authenticated
  using ((select public.is_school_admin()))
  with check ((select public.is_school_admin()));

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

create or replace function public.submit_contact_message(
  p_name text, p_email text, p_topic text, p_message text, p_website text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_message text := btrim(coalesce(p_message, ''));
begin
  if btrim(coalesce(p_website, '')) <> '' then return true; end if;
  if char_length(v_name) not between 2 and 100 then raise exception 'Enter your name (2 to 100 characters).' using errcode = '22023'; end if;
  if char_length(v_email) not between 3 and 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address.' using errcode = '22023'; end if;
  if p_topic not in ('Admissions', 'Student support', 'Teacher support', 'General question') then raise exception 'Choose a message topic.' using errcode = '22023'; end if;
  if char_length(v_message) not between 10 and 2000 then raise exception 'Your message should be between 10 and 2000 characters.' using errcode = '22023'; end if;
  insert into public.contact_messages (name, email, topic, message) values (v_name, v_email, p_topic, v_message);
  return true;
end;
$$;
revoke all on function public.submit_contact_message(text,text,text,text,text) from public;
grant execute on function public.submit_contact_message(text,text,text,text,text) to anon, authenticated;

drop policy if exists "Students can upload passport images" on storage.objects;
create policy "Students can upload passport images" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'student-passports' and (storage.foldername(name))[1] = 'incoming');
drop policy if exists "School admins can view passport images" on storage.objects;
create policy "School admins can view passport images" on storage.objects
  for select to authenticated
  using (bucket_id = 'student-passports' and (select public.is_school_admin()));
drop policy if exists "School admins can delete passport images" on storage.objects;
create policy "School admins can delete passport images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'student-passports' and (select public.is_school_admin()));

create or replace function public.register_student(
  p_name text, p_surname text, p_address text, p_phone text, p_guardian_phone text,
  p_gender text, p_class_level text, p_passport_path text, p_password text
)
returns table(student_id text)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text := btrim(p_name);
  v_surname text := btrim(p_surname);
  v_student_id text;
  v_base text;
  v_suffix integer := 1;
begin
  if v_name = '' or char_length(v_name) > 80 or v_surname = '' or char_length(v_surname) > 80 then
    raise exception 'Enter a valid name and surname.' using errcode = '22023';
  end if;
  if btrim(p_address) = '' or char_length(p_address) > 240 or btrim(p_phone) = '' or char_length(p_phone) > 30
    or btrim(p_guardian_phone) = '' or char_length(p_guardian_phone) > 30 then
    raise exception 'Enter a valid address, phone number, and parent or guardian phone number.' using errcode = '22023';
  end if;
  if p_gender not in ('Female', 'Male', 'Prefer not to say') then
    raise exception 'Choose a valid gender option.' using errcode = '22023';
  end if;
  if p_class_level not in ('JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3') then
    raise exception 'Choose a class from JSS1 to SS3.' using errcode = '22023';
  end if;
  if char_length(p_password) < 8 or char_length(p_password) > 100 then
    raise exception 'The student password must be between 8 and 100 characters.' using errcode = '22023';
  end if;
  if p_passport_path !~ '^incoming/[0-9a-fA-F-]{36}\.(jpg|png|webp)$' or not exists (
    select 1 from storage.objects where bucket_id = 'student-passports' and name = p_passport_path
  ) then
    raise exception 'Upload a valid passport photo before submitting.' using errcode = '22023';
  end if;

  v_base := trim(both '-' from left(upper(regexp_replace(v_name || '-' || v_surname, '[^A-Za-z0-9]+', '-', 'g')), 38));
  if v_base = '' then v_base := 'STUDENT'; end if;
  v_student_id := v_base;
  loop
    begin
      insert into public.students (student_id, name, surname, address, phone, guardian_phone, gender, class_level, passport_path, password_hash)
      values (v_student_id, v_name, v_surname, btrim(p_address), btrim(p_phone), btrim(p_guardian_phone), p_gender, p_class_level,
        p_passport_path, extensions.crypt(p_password, extensions.gen_salt('bf')));
      exit;
    exception when unique_violation then
      v_suffix := v_suffix + 1;
      v_student_id := left(v_base, 38 - char_length('-' || v_suffix::text)) || '-' || v_suffix::text;
    end;
  end loop;
  return query select v_student_id;
end;
$$;
revoke all on function public.register_student(text,text,text,text,text,text,text,text,text) from public;
grant execute on function public.register_student(text,text,text,text,text,text,text,text,text) to anon, authenticated;

-- Student self-service profile: reveal only the matching active student's own details.
create or replace function public.get_student_profile(p_student_id text, p_password text)
returns table(student_id text, name text, surname text, address text, phone text, gender text, class_level text, status text)
language sql stable security definer
set search_path = ''
as $$
  select s.student_id, s.name, s.surname, s.address, s.phone, s.gender, s.class_level, s.status
  from public.students s
  where upper(s.student_id) = upper(btrim(p_student_id))
    and s.status = 'Active'
    and s.password_hash = extensions.crypt(p_password, s.password_hash)
  limit 1;
$$;
revoke all on function public.get_student_profile(text,text) from public;
grant execute on function public.get_student_profile(text,text) to anon, authenticated;

create or replace function public.admin_reset_student_password(p_student_uuid uuid, p_new_password text)
returns table(student_id text)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_student_id text;
begin
  if not (select public.is_school_admin()) then raise exception 'Admin access is required.' using errcode = '42501'; end if;
  if char_length(p_new_password) < 8 or char_length(p_new_password) > 100 then raise exception 'The temporary password must be between 8 and 100 characters.' using errcode = '22023'; end if;
  update public.students as s
    set password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf'))
    where s.id = p_student_uuid returning s.student_id into v_student_id;
  if not found then raise exception 'Student not found.' using errcode = 'P0002'; end if;
  return query select v_student_id;
end;
$$;
revoke all on function public.admin_reset_student_password(uuid,text) from public;
grant execute on function public.admin_reset_student_password(uuid,text) to authenticated;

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
  if not found then raise exception 'Student not found.' using errcode = 'P0002'; end if;
  return query select v_passport_path;
end;
$$;
revoke all on function public.admin_delete_student(uuid) from public;
grant execute on function public.admin_delete_student(uuid) to authenticated;
