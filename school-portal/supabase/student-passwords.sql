-- Upgrade an existing Northstar portal from access codes to student passwords.
create extension if not exists pgcrypto with schema extensions;

alter table public.students add column if not exists guardian_phone text;
alter table public.students add column if not exists password_hash text;
alter table public.students alter column access_code_hash drop not null;

-- Existing students can continue using their old access code as their initial password.
update public.students
set password_hash = access_code_hash
where password_hash is null and access_code_hash is not null;

drop function if exists public.register_student(text,text,text,text,text,text,text,text);
drop function if exists public.get_student_profile(text,text);
drop function if exists public.admin_reset_access_code(uuid,text);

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
  if btrim(p_address) = '' or char_length(p_address) > 240
    or btrim(p_phone) = '' or char_length(p_phone) > 30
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
      insert into public.students
        (student_id, name, surname, address, phone, guardian_phone, gender, class_level, passport_path, password_hash)
      values
        (v_student_id, v_name, v_surname, btrim(p_address), btrim(p_phone), btrim(p_guardian_phone),
         p_gender, p_class_level, p_passport_path, extensions.crypt(p_password, extensions.gen_salt('bf')));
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
  if not (select public.is_school_admin()) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if char_length(p_new_password) < 8 or char_length(p_new_password) > 100 then
    raise exception 'The temporary password must be between 8 and 100 characters.' using errcode = '22023';
  end if;
  update public.students as s
    set password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf'))
    where s.id = p_student_uuid
    returning s.student_id into v_student_id;
  if not found then raise exception 'Student not found.' using errcode = 'P0002'; end if;
  return query select v_student_id;
end;
$$;
revoke all on function public.admin_reset_student_password(uuid,text) from public;
grant execute on function public.admin_reset_student_password(uuid,text) to authenticated;
