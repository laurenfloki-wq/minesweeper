-- 0003_projects: projects, scopes, estimates, checklists (Section 4.4).

create type public.project_type as enum (
  'bathroom','kitchen','painting','flooring','roof','deck','fence','garage',
  'pool','whole_house','new_build','extension'
);
create type public.project_status as enum ('draft','scoped','brief_sent','in_progress','complete','archived');
create type public.finish_level as enum ('essential','standard','premium');
create type public.scope_status as enum ('current','superseded');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  homeowner_id uuid not null references public.profiles (id) on delete cascade,
  project_type public.project_type not null,
  status public.project_status not null default 'draft',
  answers jsonb not null default '{}'::jsonb,
  measured_sections jsonb not null default '[]'::jsonb,
  region_state public.au_state,
  region_locality text,
  finish_level public.finish_level not null default 'standard',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create policy projects_owner_all_select on public.projects
  for select using (homeowner_id = auth.uid() or public.is_admin());
create policy projects_owner_insert on public.projects
  for insert with check (homeowner_id = auth.uid());
create policy projects_owner_update on public.projects
  for update using (homeowner_id = auth.uid() or public.is_admin())
  with check (homeowner_id = auth.uid() or public.is_admin());
create policy projects_owner_delete on public.projects
  for delete using (homeowner_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- scopes: versioned; trades can read a scope ONLY through an accepted brief
-- (policy references brief_recipients, created in 0004; the trade-read
-- policy is added there to keep each object with its dependency).
-- ---------------------------------------------------------------------------
create table public.scopes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  version integer not null default 1,
  scope_json jsonb not null,
  generated_by_model text not null default 'fallback:template',
  pdf_storage_path text,
  status public.scope_status not null default 'current',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version)
);

alter table public.scopes enable row level security;

create trigger scopes_updated_at before update on public.scopes
  for each row execute function public.set_updated_at();

create or replace function public.owns_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects pr
    where pr.id = p_project_id and pr.homeowner_id = auth.uid()
  );
$$;

create policy scopes_owner_select on public.scopes
  for select using (public.owns_project(project_id) or public.is_admin());
create policy scopes_owner_insert on public.scopes
  for insert with check (public.owns_project(project_id));
create policy scopes_owner_update on public.scopes
  for update using (public.owns_project(project_id) or public.is_admin())
  with check (public.owns_project(project_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- estimates: all figures integer cents AUD; benchmark version recorded for
-- reproducibility (Section 4.4 / M3).
-- ---------------------------------------------------------------------------
create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scope_version integer not null,
  benchmark_table_version text not null,
  materials_low bigint not null check (materials_low >= 0),
  materials_high bigint not null check (materials_high >= materials_low),
  labour_low bigint not null check (labour_low >= 0),
  labour_high bigint not null check (labour_high >= labour_low),
  total_low bigint not null check (total_low >= 0),
  total_high bigint not null check (total_high >= total_low),
  duration_days_low integer not null check (duration_days_low >= 1),
  duration_days_high integer not null check (duration_days_high >= duration_days_low),
  line_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.estimates enable row level security;

create trigger estimates_updated_at before update on public.estimates
  for each row execute function public.set_updated_at();

create policy estimates_owner_select on public.estimates
  for select using (public.owns_project(project_id) or public.is_admin());
create policy estimates_owner_insert on public.estimates
  for insert with check (public.owns_project(project_id));

-- ---------------------------------------------------------------------------
-- checklists: phases jsonb derived deterministically from the scope.
-- ---------------------------------------------------------------------------
create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scope_version integer not null,
  phases jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, scope_version)
);

alter table public.checklists enable row level security;

create trigger checklists_updated_at before update on public.checklists
  for each row execute function public.set_updated_at();

create policy checklists_owner_select on public.checklists
  for select using (public.owns_project(project_id) or public.is_admin());
create policy checklists_owner_insert on public.checklists
  for insert with check (public.owns_project(project_id));
create policy checklists_owner_update on public.checklists
  for update using (public.owns_project(project_id))
  with check (public.owns_project(project_id));
