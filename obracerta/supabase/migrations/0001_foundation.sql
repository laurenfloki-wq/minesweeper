-- 0001_foundation: extensions, shared trigger, profiles, operational tables.
-- RLS is enabled on every table in the same migration that creates it
-- (Non-Negotiable 5): no table exists without RLS, ever.

create extension if not exists pgcrypto;

-- Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (Section 4.1)
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('homeowner', 'trade', 'supplier', 'admin');
create type public.au_state as enum ('ACT', 'NSW', 'NT', 'QLD', 'SA', 'TAS', 'VIC', 'WA');
create type public.locality_class as enum ('capital', 'regional');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'homeowner',
  display_name text not null default '',
  region_state public.au_state,
  region_locality text,
  locality_class public.locality_class not null default 'capital',
  phone text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role escalation guard: users may never change their own role to admin.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
as $$
begin
  -- auth.uid() is null in service-role/admin provisioning contexts; a JWT
  -- user may never grant themselves admin.
  if new.role = 'admin' and old.role is distinct from 'admin' and auth.uid() is not null then
    raise exception 'role escalation is not permitted';
  end if;
  return new;
end;
$$;

create trigger profiles_role_guard before update on public.profiles
  for each row when (new.role is distinct from old.role)
  execute function public.guard_profile_role();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create policy profiles_select_own on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy profiles_insert_own on public.profiles
  for insert with check (id = auth.uid() and role <> 'admin');

create policy profiles_update_own on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- audit_log (Section 4.8): all admin/moderation/reveal events. Insert happens
-- inside security-definer functions only; users cannot write it directly.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  subject_table text not null,
  subject_id uuid,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_log enable row level security;

create policy audit_log_admin_read on public.audit_log
  for select using (public.is_admin());
-- no insert/update/delete policies: only definer functions write here.

create or replace function public.log_audit(
  p_action text,
  p_subject_table text,
  p_subject_id uuid,
  p_detail jsonb default '{}'::jsonb
) returns void
language sql
security definer
set search_path = public
as $$
  insert into public.audit_log (actor_id, action, subject_table, subject_id, detail)
  values (auth.uid(), p_action, p_subject_table, p_subject_id, p_detail);
$$;

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create trigger notifications_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();

create policy notifications_own_read on public.notifications
  for select using (recipient_id = auth.uid());

create policy notifications_own_update on public.notifications
  for update using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

-- ---------------------------------------------------------------------------
-- rate_limit_buckets (Section 4.8 / 13.4): enforced atomically in one
-- function; scoped per user + action (per-tenant, Non-Negotiable 5).
-- ---------------------------------------------------------------------------
create table public.rate_limit_buckets (
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, action, window_start)
);

alter table public.rate_limit_buckets enable row level security;
-- no policies: only the definer function below touches this table.

-- Atomic check-and-increment. Returns true if the action is allowed.
-- Window length and limit are passed by the caller (server code holds the
-- policy: scope generation 5/hour, brief sends 10/day).
create or replace function public.consume_rate_limit(
  p_action text,
  p_limit integer,
  p_window interval
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  if auth.uid() is null then
    return false;
  end if;
  -- Fixed window keyed by truncating now() to the window length.
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window)
  );

  insert into public.rate_limit_buckets as b (user_id, action, window_start, count)
  values (auth.uid(), p_action, v_window_start, 1)
  on conflict (user_id, action, window_start)
  do update set count = b.count + 1, updated_at = now()
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;
