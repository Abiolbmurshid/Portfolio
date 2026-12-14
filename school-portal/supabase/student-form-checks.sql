-- Add server-side phone and address checks while leaving existing rows untouched.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'students_phone_format_check'
      and conrelid = 'public.students'::regclass
  ) then
    alter table public.students
      add constraint students_phone_format_check
      check (
        phone ~ '^\+?[0-9 ().-]+$'
        and length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'students_guardian_phone_format_check'
      and conrelid = 'public.students'::regclass
  ) then
    alter table public.students
      add constraint students_guardian_phone_format_check
      check (
        guardian_phone is null
        or (
          guardian_phone ~ '^\+?[0-9 ().-]+$'
          and length(regexp_replace(guardian_phone, '[^0-9]', '', 'g')) between 7 and 15
        )
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'students_address_nonblank_check'
      and conrelid = 'public.students'::regclass
  ) then
    alter table public.students
      add constraint students_address_nonblank_check
      check (length(btrim(address)) between 5 and 240) not valid;
  end if;
end;
$$;
