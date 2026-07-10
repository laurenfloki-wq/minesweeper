-- 0007_benchmarks: estimation data tables (Section 4.7). Versioned; public
-- read of the current version via a view; writes admin-only.

create type public.rate_unit as enum ('m2','lm','item','job');

create table public.benchmark_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  effective_date date not null,
  source_notes text not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.benchmark_versions enable row level security;
create trigger benchmark_versions_updated_at before update on public.benchmark_versions
  for each row execute function public.set_updated_at();

create unique index benchmark_versions_one_current
  on public.benchmark_versions (is_current) where is_current;

create table public.benchmark_rates (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.benchmark_versions (id) on delete cascade,
  project_type public.project_type not null,
  component text not null,
  unit public.rate_unit not null,
  rate_low_cents bigint not null check (rate_low_cents >= 0),
  rate_high_cents bigint not null check (rate_high_cents >= rate_low_cents),
  labour_share numeric(3, 2) not null check (labour_share between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, project_type, component)
);

alter table public.benchmark_rates enable row level security;
create trigger benchmark_rates_updated_at before update on public.benchmark_rates
  for each row execute function public.set_updated_at();

create table public.region_multipliers (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.benchmark_versions (id) on delete cascade,
  state public.au_state not null,
  locality_class public.locality_class not null,
  multiplier numeric(4, 2) not null check (multiplier > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, state, locality_class)
);

alter table public.region_multipliers enable row level security;
create trigger region_multipliers_updated_at before update on public.region_multipliers
  for each row execute function public.set_updated_at();

create table public.finish_multipliers (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.benchmark_versions (id) on delete cascade,
  finish_level public.finish_level not null,
  multiplier numeric(4, 2) not null check (multiplier > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, finish_level)
);

alter table public.finish_multipliers enable row level security;
create trigger finish_multipliers_updated_at before update on public.finish_multipliers
  for each row execute function public.set_updated_at();

-- Admin-only writes; reads via the view below.
create policy benchmark_versions_admin_all on public.benchmark_versions
  for all using (public.is_admin()) with check (public.is_admin());
create policy benchmark_rates_admin_all on public.benchmark_rates
  for all using (public.is_admin()) with check (public.is_admin());
create policy region_multipliers_admin_all on public.region_multipliers
  for all using (public.is_admin()) with check (public.is_admin());
create policy finish_multipliers_admin_all on public.finish_multipliers
  for all using (public.is_admin()) with check (public.is_admin());

-- Public read of the CURRENT version's derived rates (Section 4.7).
create or replace view public.current_benchmark_rates
with (security_invoker = false)
as
select bv.version, br.project_type, br.component, br.unit,
       br.rate_low_cents, br.rate_high_cents, br.labour_share
from public.benchmark_rates br
join public.benchmark_versions bv on bv.id = br.version_id
where bv.is_current;

create or replace view public.current_region_multipliers
with (security_invoker = false)
as
select bv.version, rm.state, rm.locality_class, rm.multiplier
from public.region_multipliers rm
join public.benchmark_versions bv on bv.id = rm.version_id
where bv.is_current;

create or replace view public.current_finish_multipliers
with (security_invoker = false)
as
select bv.version, fm.finish_level, fm.multiplier
from public.finish_multipliers fm
join public.benchmark_versions bv on bv.id = fm.version_id
where bv.is_current;

grant select on public.current_benchmark_rates, public.current_region_multipliers,
  public.current_finish_multipliers to anon, authenticated;
