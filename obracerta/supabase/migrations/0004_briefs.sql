-- 0004_briefs: the lead object (Section 4.5, 8.2). Exclusive briefs, max 3
-- recipients enforced atomically, contact reveal gated by DB design.

create type public.brief_status as enum ('sent','viewed','quoted','declined','withdrawn','expired');
create type public.recipient_status as enum ('sent','viewed','quoted','declined','accepted');

create table public.briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scope_id uuid not null references public.scopes (id),
  homeowner_id uuid not null references public.profiles (id) on delete cascade,
  message text not null default '' check (char_length(message) <= 2000),
  status public.brief_status not null default 'sent',
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.briefs enable row level security;

create trigger briefs_updated_at before update on public.briefs
  for each row execute function public.set_updated_at();

create table public.brief_recipients (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs (id) on delete cascade,
  trade_business_id uuid not null references public.trade_businesses (id) on delete cascade,
  status public.recipient_status not null default 'sent',
  quote_amount_low_cents bigint check (quote_amount_low_cents is null or quote_amount_low_cents >= 0),
  quote_amount_high_cents bigint check (
    quote_amount_high_cents is null or quote_amount_high_cents >= coalesce(quote_amount_low_cents, 0)
  ),
  quote_notes text check (quote_notes is null or char_length(quote_notes) <= 4000),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brief_id, trade_business_id)
);

alter table public.brief_recipients enable row level security;

create trigger brief_recipients_updated_at before update on public.brief_recipients
  for each row execute function public.set_updated_at();

-- Defence in depth for the max-3 rule: a constraint trigger backs up the
-- atomic function (which is the only write path anyway).
create or replace function public.enforce_max_recipients()
returns trigger
language plpgsql
as $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.brief_recipients where brief_id = new.brief_id;
  if v_count > 3 then
    raise exception 'a brief may have at most 3 recipients';
  end if;
  return new;
end;
$$;

create constraint trigger brief_recipients_max3
  after insert on public.brief_recipients
  deferrable initially deferred
  for each row execute function public.enforce_max_recipients();

create or replace function public.is_business_owner(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.trade_businesses tb
    where tb.id = p_business_id and tb.owner_profile_id = auth.uid()
  );
$$;

-- Security-definer membership checks: policies on briefs and
-- brief_recipients reference each other, so inlining the subqueries would
-- recurse through RLS. Definer functions evaluate without re-entering it.
create or replace function public.is_brief_recipient(p_brief_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.brief_recipients br
    join public.trade_businesses tb on tb.id = br.trade_business_id
    where br.brief_id = p_brief_id and tb.owner_profile_id = auth.uid()
  );
$$;

create or replace function public.owns_brief(p_brief_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.briefs b
    where b.id = p_brief_id and b.homeowner_id = auth.uid()
  );
$$;

create or replace function public.can_read_scope_via_brief(p_scope_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.briefs b
    join public.brief_recipients br on br.brief_id = b.id
    join public.trade_businesses tb on tb.id = br.trade_business_id
    where b.scope_id = p_scope_id and tb.owner_profile_id = auth.uid()
  );
$$;

-- Homeowner sees own briefs fully; recipients see the brief row (not
-- homeowner contact; contact never lives on the brief, it lives on
-- profiles, which trades cannot read).
create policy briefs_owner_select on public.briefs
  for select using (homeowner_id = auth.uid() or public.is_admin());

create policy briefs_recipient_select on public.briefs
  for select using (public.is_brief_recipient(id));

create policy brief_recipients_owner_select on public.brief_recipients
  for select using (
    public.is_admin()
    or public.owns_brief(brief_id)
    or public.is_business_owner(trade_business_id)
  );

-- All writes to briefs/brief_recipients flow through the atomic definer
-- functions below - no direct insert/update policies for either table.

-- Trades may read the scope attached to a brief they received (Section 4.4).
create policy scopes_recipient_select on public.scopes
  for select using (public.can_read_scope_via_brief(id));

-- ---------------------------------------------------------------------------
-- send_brief: atomic insert-with-count-check (no read-then-write race):
-- the recipient count is validated inside one transaction with the brief
-- row locked. Also enforces the 10/day rate limit (Section 13.4).
-- ---------------------------------------------------------------------------
create or replace function public.send_brief(
  p_project_id uuid,
  p_scope_id uuid,
  p_message text,
  p_recipient_business_ids uuid[]
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brief_id uuid;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if not public.owns_project(p_project_id) then
    raise exception 'not your project';
  end if;
  if not exists (select 1 from public.scopes s where s.id = p_scope_id and s.project_id = p_project_id) then
    raise exception 'scope does not belong to project';
  end if;

  v_count := coalesce(array_length(p_recipient_business_ids, 1), 0);
  if v_count < 1 or v_count > 3 then
    raise exception 'a brief must go to between 1 and 3 trades';
  end if;

  if not public.consume_rate_limit('send_brief', 10, interval '1 day') then
    raise exception 'rate limit exceeded: briefs per day';
  end if;

  insert into public.briefs (project_id, scope_id, homeowner_id, message)
  values (p_project_id, p_scope_id, auth.uid(), coalesce(p_message, ''))
  returning id into v_brief_id;

  insert into public.brief_recipients (brief_id, trade_business_id)
  select v_brief_id, distinct_ids.id
  from (select distinct unnest(p_recipient_business_ids) as id) distinct_ids
  join public.trade_businesses tb on tb.id = distinct_ids.id and tb.visibility = true;

  if (select count(*) from public.brief_recipients where brief_id = v_brief_id) <> v_count then
    raise exception 'one or more selected trades are not available';
  end if;

  update public.projects set status = 'brief_sent' where id = p_project_id;
  perform public.log_audit('brief_sent', 'briefs', v_brief_id,
    jsonb_build_object('recipients', v_count));

  return v_brief_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- accept_quote: homeowner accepts one recipient's quote. This is THE contact
-- reveal event (Non-Negotiable 6): logged, and only after this does
-- get_brief_contact return anything to that trade.
-- ---------------------------------------------------------------------------
create or replace function public.accept_quote(p_brief_id uuid, p_recipient_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project_id uuid;
begin
  select b.project_id into v_project_id
  from public.briefs b
  where b.id = p_brief_id and b.homeowner_id = auth.uid()
  for update;
  if v_project_id is null then
    raise exception 'brief not found';
  end if;

  update public.brief_recipients
  set status = 'accepted', updated_at = now()
  where id = p_recipient_id and brief_id = p_brief_id and status = 'quoted';
  if not found then
    raise exception 'recipient has not quoted or does not belong to this brief';
  end if;

  update public.projects set status = 'in_progress' where id = v_project_id;

  perform public.log_audit('contact_revealed', 'brief_recipients', p_recipient_id,
    jsonb_build_object('brief_id', p_brief_id));
end;
$$;

-- Contact reveal read path: a definer function, not a column grant, so the
-- gate lives in the database (Section 4.5). Returns zero rows pre-reveal.
create or replace function public.get_brief_contact(p_brief_id uuid)
returns table (display_name text, phone text)
language sql
security definer
set search_path = public
as $$
  select p.display_name, p.phone
  from public.briefs b
  join public.brief_recipients br on br.brief_id = b.id and br.status = 'accepted'
  join public.trade_businesses tb on tb.id = br.trade_business_id
  join public.profiles p on p.id = b.homeowner_id
  where b.id = p_brief_id
    and tb.owner_profile_id = auth.uid();
$$;

-- Homeowner withdraws a brief.
create or replace function public.withdraw_brief(p_brief_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.briefs
  set status = 'withdrawn', updated_at = now()
  where id = p_brief_id and homeowner_id = auth.uid() and status in ('sent','viewed','quoted');
  if not found then
    raise exception 'brief cannot be withdrawn';
  end if;
  perform public.log_audit('brief_withdrawn', 'briefs', p_brief_id, '{}'::jsonb);
end;
$$;

-- Trade marks a brief viewed.
create or replace function public.mark_brief_viewed(p_recipient_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.brief_recipients br
  set status = 'viewed', updated_at = now()
  where br.id = p_recipient_id
    and br.status = 'sent'
    and public.is_business_owner(br.trade_business_id);
end;
$$;
