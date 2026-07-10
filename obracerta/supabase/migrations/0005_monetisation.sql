-- 0005_monetisation: subscription tier metering (Section 8.3) and the trade
-- quote/decline path. No pay-per-lead mechanics anywhere (Non-Negotiable 1):
-- trades are NEVER charged for receiving a brief; the free tier is limited
-- only in how many briefs it can RESPOND to per month.

create table public.brief_response_usage (
  trade_business_id uuid not null references public.trade_businesses (id) on delete cascade,
  month date not null, -- first day of month
  count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trade_business_id, month)
);

alter table public.brief_response_usage enable row level security;

create policy brief_response_usage_owner_read on public.brief_response_usage
  for select using (public.is_business_owner(trade_business_id) or public.is_admin());
-- writes only via the definer function below.

-- Atomic increment-and-check (Section 8.3): quota consumed and validated in
-- one statement, so concurrent responses cannot exceed the free-tier cap.
create or replace function public.consume_brief_response(p_business_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tier public.subscription_tier;
  v_count integer;
  c_free_quota constant integer := 2;
begin
  select subscription_tier into v_tier
  from public.trade_businesses where id = p_business_id;
  if v_tier is null then
    return false;
  end if;
  if v_tier in ('pro', 'featured') then
    return true; -- unlimited responses on paid tiers
  end if;

  insert into public.brief_response_usage as u (trade_business_id, month, count)
  values (p_business_id, date_trunc('month', now())::date, 1)
  on conflict (trade_business_id, month)
  do update set count = u.count + 1, updated_at = now()
  returning count into v_count;

  if v_count > c_free_quota then
    -- roll the failed attempt back out so a later month upgrade is clean
    update public.brief_response_usage
    set count = count - 1, updated_at = now()
    where trade_business_id = p_business_id and month = date_trunc('month', now())::date;
    return false;
  end if;
  return true;
end;
$$;

-- Trade responds to a brief: quote RANGE + notes, or decline with reason.
create or replace function public.respond_to_brief(
  p_recipient_id uuid,
  p_action text, -- 'quote' | 'decline'
  p_quote_low_cents bigint default null,
  p_quote_high_cents bigint default null,
  p_notes text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_business_id uuid;
  v_brief_id uuid;
begin
  select br.trade_business_id, br.brief_id into v_business_id, v_brief_id
  from public.brief_recipients br
  where br.id = p_recipient_id
    and br.status in ('sent', 'viewed')
    and public.is_business_owner(br.trade_business_id)
  for update;
  if v_business_id is null then
    raise exception 'brief response not available';
  end if;

  if p_action = 'quote' then
    if p_quote_low_cents is null or p_quote_high_cents is null or p_quote_high_cents < p_quote_low_cents then
      raise exception 'a quote requires a valid low-high range';
    end if;
    if not public.consume_brief_response(v_business_id) then
      raise exception 'free tier monthly response limit reached - upgrade to respond to more briefs';
    end if;
    update public.brief_recipients
    set status = 'quoted',
        quote_amount_low_cents = p_quote_low_cents,
        quote_amount_high_cents = p_quote_high_cents,
        quote_notes = p_notes,
        responded_at = now(),
        updated_at = now()
    where id = p_recipient_id;
    update public.briefs set status = 'quoted', updated_at = now()
    where id = v_brief_id and status in ('sent', 'viewed');
  elsif p_action = 'decline' then
    update public.brief_recipients
    set status = 'declined', quote_notes = p_notes, responded_at = now(), updated_at = now()
    where id = p_recipient_id;
  else
    raise exception 'unknown action %', p_action;
  end if;

  perform public.log_audit('brief_response', 'brief_recipients', p_recipient_id,
    jsonb_build_object('action', p_action));
end;
$$;

-- Stripe webhook writes land through this admin-only function (called with
-- the service role from the webhook route, never from the browser).
create or replace function public.set_subscription_tier(
  p_business_id uuid,
  p_tier public.subscription_tier,
  p_stripe_customer_id text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.trade_businesses
  set subscription_tier = p_tier,
      stripe_customer_id = coalesce(p_stripe_customer_id, stripe_customer_id),
      updated_at = now()
  where id = p_business_id;
  perform public.log_audit('subscription_changed', 'trade_businesses', p_business_id,
    jsonb_build_object('tier', p_tier));
end;
$$;

-- Only service-role/admin contexts may execute tier changes.
revoke execute on function public.set_subscription_tier from public, anon, authenticated;
