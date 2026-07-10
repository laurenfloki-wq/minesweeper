-- 0002_businesses: trade_businesses (Section 4.2) and supplier_listings (4.3).

create type public.licence_status as enum ('unverified', 'self_declared', 'verified');
create type public.price_band as enum ('$', '$$', '$$$');
create type public.subscription_tier as enum ('free', 'pro', 'featured');

-- ABN checksum (official ATO algorithm), enforced at the database so no
-- application path can insert an invalid ABN.
create or replace function public.is_valid_abn(p_abn text)
returns boolean
language plpgsql
immutable
as $$
declare
  v text;
  weights int[] := array[10,1,3,5,7,9,11,13,15,17,19];
  total int := 0;
  d int;
begin
  v := regexp_replace(coalesce(p_abn, ''), '\s', '', 'g');
  if v !~ '^\d{11}$' then
    return false;
  end if;
  for i in 1..11 loop
    d := substr(v, i, 1)::int;
    if i = 1 then
      d := d - 1;
    end if;
    total := total + d * weights[i];
  end loop;
  return total % 89 = 0;
end;
$$;

create table public.trade_businesses (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 120),
  abn text not null check (public.is_valid_abn(abn)),
  trade_categories text[] not null default '{}',
  licence_state public.au_state,
  licence_number text,
  licence_status public.licence_status not null default 'unverified',
  insurance_declared boolean not null default false,
  service_regions text[] not null default '{}',
  price_band public.price_band not null default '$$',
  description text not null default '' check (char_length(description) <= 4000),
  photo_urls text[] not null default '{}',
  subscription_tier public.subscription_tier not null default 'free',
  stripe_customer_id text,
  visibility boolean not null default false,
  is_example boolean not null default false, -- seed listings flag, removed at launch gate
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_profile_id)
);

alter table public.trade_businesses enable row level security;

create trigger trade_businesses_updated_at before update on public.trade_businesses
  for each row execute function public.set_updated_at();

-- Controlled vocabulary guard (mirrors src/config/tradeCategories.ts).
create or replace function public.valid_trade_categories(p_categories text[])
returns boolean
language sql
immutable
as $$
  select coalesce(p_categories, '{}') <@ array[
    'builder','carpenter','plumber','electrician','waterproofer','tiler','painter',
    'plasterer','roofer','concreter','landscaper','fencer','flooring_installer',
    'cabinet_maker','glazier','demolition','pool_builder','hvac'
  ]::text[];
$$;

alter table public.trade_businesses
  add constraint trade_categories_vocab check (public.valid_trade_categories(trade_categories));

-- verified status can only be set by admin paths (definer function below);
-- owners may set unverified/self_declared.
create or replace function public.guard_licence_status()
returns trigger
language plpgsql
as $$
begin
  if new.licence_status = 'verified' and not public.is_admin() then
    raise exception 'licence verification is an admin action';
  end if;
  return new;
end;
$$;

create trigger trade_businesses_licence_guard before insert or update on public.trade_businesses
  for each row execute function public.guard_licence_status();

create policy trade_businesses_public_read on public.trade_businesses
  for select using (visibility = true or owner_profile_id = auth.uid() or public.is_admin());

create policy trade_businesses_owner_insert on public.trade_businesses
  for insert with check (owner_profile_id = auth.uid());

create policy trade_businesses_owner_update on public.trade_businesses
  for update using (owner_profile_id = auth.uid() or public.is_admin())
  with check (owner_profile_id = auth.uid() or public.is_admin());

create policy trade_businesses_owner_delete on public.trade_businesses
  for delete using (owner_profile_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- supplier_listings (Section 4.3)
-- ---------------------------------------------------------------------------
create table public.supplier_listings (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles (id) on delete cascade,
  store_name text not null check (char_length(store_name) between 2 and 120),
  categories text[] not null default '{}',
  regions text[] not null default '{}',
  price_band public.price_band not null default '$$',
  description text not null default '' check (char_length(description) <= 4000),
  photo_urls text[] not null default '{}',
  website_url text,
  visibility boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.supplier_listings enable row level security;

create trigger supplier_listings_updated_at before update on public.supplier_listings
  for each row execute function public.set_updated_at();

create policy supplier_listings_public_read on public.supplier_listings
  for select using (visibility = true or owner_profile_id = auth.uid() or public.is_admin());

create policy supplier_listings_owner_all on public.supplier_listings
  for insert with check (owner_profile_id = auth.uid());

create policy supplier_listings_owner_update on public.supplier_listings
  for update using (owner_profile_id = auth.uid() or public.is_admin())
  with check (owner_profile_id = auth.uid() or public.is_admin());

create policy supplier_listings_owner_delete on public.supplier_listings
  for delete using (owner_profile_id = auth.uid() or public.is_admin());
