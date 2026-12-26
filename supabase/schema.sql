-- ============================================================================
-- Class Deadlines — Supabase setup
--
--  >>>  IMPORTANT: change the default class passcode 'class2026' below to your
--  >>>  own secret passcode BEFORE running this script. Share that passcode
--  >>>  only with your classmates.
--
-- How to run: Supabase Dashboard -> SQL Editor -> New query -> paste all of
-- this file -> Run. Safe to re-run.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.deadlines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  type text not null check (type in ('assignment', 'test', 'project', 'other')),
  due_at timestamptz not null,
  notes text default '',
  added_by text default '',
  created_at timestamptz not null default now()
);

create index if not exists deadlines_due_at_idx on public.deadlines (due_at);

-- Private settings. Holds the class passcode; never readable by clients.
create table if not exists public.app_settings (
  id boolean primary key default true check (id),
  class_passcode text not null
);

-- >>> CHANGE 'class2026' HERE <<<
insert into public.app_settings (id, class_passcode)
values (true, 'ECESecX2026')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.deadlines enable row level security;
alter table public.app_settings enable row level security;

-- Anyone with the link can view deadlines.
drop policy if exists "deadlines are viewable by everyone" on public.deadlines;
create policy "deadlines are viewable by everyone"
  on public.deadlines for select
  to anon, authenticated
  using (true);

-- No INSERT / UPDATE / DELETE policies on deadlines: direct writes are blocked.
-- All writes go through the passcode-checked functions below.

-- app_settings: no policies at all, so nobody can read the passcode.
revoke all on table public.app_settings from anon, authenticated;
revoke insert, update, delete, truncate on table public.deadlines from anon, authenticated;
grant select on table public.deadlines to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Passcode-protected write functions (SECURITY DEFINER)
-- ---------------------------------------------------------------------------
create or replace function public.check_class_passcode(p_passcode text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_settings
    where id = true and class_passcode = p_passcode
  );
$$;

-- Internal helper: not callable by clients.
revoke all on function public.check_class_passcode(text) from public, anon, authenticated;

-- Map free-text subjects containing a known subject code to just that code,
-- e.g. 'ETC15 - Intro to AI' -> 'ETC15'. Unknown subjects are kept (trimmed).
create or replace function public.normalize_subject(p_subject text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  code text;
begin
  foreach code in array array['ESC131', 'ESC132', 'ESC133', 'ESC134', 'ESC135', 'HSCC16', 'HSCC18', 'ETC15', 'PLC14', 'CYE12', 'MAE11', 'AEC17']
  loop
    if coalesce(p_subject, '') ~* ('\m' || code || '\M') then
      return code;
    end if;
  end loop;
  return trim(coalesce(p_subject, ''));
end;
$$;

create or replace function public.add_deadline(
  p_passcode text,
  p_title text,
  p_subject text,
  p_type text,
  p_due_at timestamptz,
  p_notes text default '',
  p_added_by text default ''
)
returns public.deadlines
language plpgsql
security definer
set search_path = public
as $$
declare
  new_row public.deadlines;
begin
  if not public.check_class_passcode(p_passcode) then
    raise exception 'Invalid class passcode';
  end if;

  if coalesce(trim(p_added_by), '') = '' then
    raise exception 'Your name is required';
  end if;

  insert into public.deadlines (title, subject, type, due_at, notes, added_by)
  values (
    trim(p_title),
    public.normalize_subject(p_subject),
    p_type,
    p_due_at,
    coalesce(p_notes, ''),
    coalesce(trim(p_added_by), '')
  )
  returning * into new_row;

  return new_row;
end;
$$;

create or replace function public.update_deadline(
  p_passcode text,
  p_id uuid,
  p_title text,
  p_subject text,
  p_type text,
  p_due_at timestamptz,
  p_notes text default '',
  p_added_by text default ''
)
returns public.deadlines
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_row public.deadlines;
begin
  if not public.check_class_passcode(p_passcode) then
    raise exception 'Invalid class passcode';
  end if;

  if coalesce(trim(p_added_by), '') = '' then
    raise exception 'Your name is required';
  end if;

  update public.deadlines
  set title = trim(p_title),
      subject = public.normalize_subject(p_subject),
      type = p_type,
      due_at = p_due_at,
      notes = coalesce(p_notes, ''),
      added_by = coalesce(trim(p_added_by), '')
  where id = p_id
  returning * into updated_row;

  if updated_row.id is null then
    raise exception 'Deadline not found';
  end if;

  return updated_row;
end;
$$;

create or replace function public.delete_deadline(
  p_passcode text,
  p_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_class_passcode(p_passcode) then
    raise exception 'Invalid class passcode';
  end if;

  delete from public.deadlines where id = p_id;
end;
$$;

revoke all on function public.add_deadline(text, text, text, text, timestamptz, text, text) from public;
revoke all on function public.update_deadline(text, uuid, text, text, text, timestamptz, text, text) from public;
revoke all on function public.delete_deadline(text, uuid) from public;

grant execute on function public.add_deadline(text, text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.update_deadline(text, uuid, text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.delete_deadline(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: broadcast changes so classmates see updates instantly
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'deadlines'
  ) then
    alter publication supabase_realtime add table public.deadlines;
  end if;
end;
$$;

-- To change the passcode later, run (with your new passcode):
--   update public.app_settings set class_passcode = 'new-passcode' where id = true;

-- ---------------------------------------------------------------------------
-- One-time cleanup: re-classify existing deadlines to their subject code.
-- Safe to run repeatedly (idempotent): rows already equal to the code are skipped.
-- ---------------------------------------------------------------------------
update public.deadlines
set subject = public.normalize_subject(subject)
where subject is distinct from public.normalize_subject(subject);
