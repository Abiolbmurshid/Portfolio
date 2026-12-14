-- Run in Supabase SQL Editor to add the public contact form and admin inbox.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  topic text not null check (topic in ('Admissions', 'Student support', 'Teacher support', 'General question')),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  status text not null default 'New' check (status in ('New', 'Read')),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
revoke all on table public.contact_messages from anon, authenticated;
grant select, update, delete on table public.contact_messages to authenticated;

drop policy if exists "School admins can manage contact messages" on public.contact_messages;
create policy "School admins can manage contact messages" on public.contact_messages
  for all to authenticated
  using ((select public.is_school_admin()))
  with check ((select public.is_school_admin()));

create or replace function public.submit_contact_message(
  p_name text,
  p_email text,
  p_topic text,
  p_message text,
  p_website text default ''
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
  -- Honeypot field for basic bot filtering; return success without saving bot submissions.
  if btrim(coalesce(p_website, '')) <> '' then return true; end if;
  if char_length(v_name) not between 2 and 100 then
    raise exception 'Enter your name (2 to 100 characters).' using errcode = '22023';
  end if;
  if char_length(v_email) not between 3 and 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid email address.' using errcode = '22023';
  end if;
  if p_topic not in ('Admissions', 'Student support', 'Teacher support', 'General question') then
    raise exception 'Choose a message topic.' using errcode = '22023';
  end if;
  if char_length(v_message) not between 10 and 2000 then
    raise exception 'Your message should be between 10 and 2000 characters.' using errcode = '22023';
  end if;

  insert into public.contact_messages (name, email, topic, message)
  values (v_name, v_email, p_topic, v_message);
  return true;
end;
$$;

revoke all on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text) to anon, authenticated;
