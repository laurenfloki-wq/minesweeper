-- 0006_reviews: review integrity (Non-Negotiable 2, Section 4.6).
-- Negative reviews publish. Right-of-reply. Removal only for ACL-legitimate
-- reasons, always logged. No pay-to-hide, no pay-to-boost.

create type public.moderation_status as enum ('live','flagged','removed_policy');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  trade_business_id uuid not null references public.trade_businesses (id) on delete cascade,
  homeowner_id uuid not null references public.profiles (id) on delete cascade,
  brief_id uuid not null references public.briefs (id),
  rating integer not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 1 and 4000),
  reply_body text check (reply_body is null or char_length(reply_body) <= 4000),
  reply_at timestamptz,
  published boolean not null default true,
  moderation_status public.moderation_status not null default 'live',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brief_id, trade_business_id)
);

alter table public.reviews enable row level security;

create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  moderator_id uuid not null,
  action text not null,
  reason text not null check (char_length(reason) >= 10),
  created_at timestamptz not null default now()
);

alter table public.moderation_log enable row level security;

create policy moderation_log_admin_read on public.moderation_log
  for select using (public.is_admin());

-- Public read of live reviews; parties see their own regardless.
create policy reviews_public_read on public.reviews
  for select using (
    (published = true and moderation_status = 'live')
    or homeowner_id = auth.uid()
    or public.is_business_owner(trade_business_id)
    or public.is_admin()
  );

-- All writes flow through the functions below (genuine-engagement check).

-- create_review: only a homeowner whose brief was quoted by AND accepted for
-- this trade may review it (platform-recorded engagement).
create or replace function public.create_review(
  p_brief_id uuid,
  p_trade_business_id uuid,
  p_rating integer,
  p_body text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review_id uuid;
begin
  if not exists (
    select 1
    from public.briefs b
    join public.brief_recipients br
      on br.brief_id = b.id
     and br.trade_business_id = p_trade_business_id
     and br.status = 'accepted'
    where b.id = p_brief_id and b.homeowner_id = auth.uid()
  ) then
    raise exception 'reviews require a platform-recorded engagement with this trade';
  end if;

  insert into public.reviews (trade_business_id, homeowner_id, brief_id, rating, body)
  values (p_trade_business_id, auth.uid(), p_brief_id, p_rating, p_body)
  returning id into v_review_id;

  perform public.log_audit('review_created', 'reviews', v_review_id, '{}'::jsonb);
  return v_review_id;
end;
$$;

-- Author may edit own review within 30 days.
create or replace function public.update_own_review(p_review_id uuid, p_rating integer, p_body text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.reviews
  set rating = p_rating, body = p_body, updated_at = now()
  where id = p_review_id
    and homeowner_id = auth.uid()
    and created_at > now() - interval '30 days';
  if not found then
    raise exception 'review not editable';
  end if;
end;
$$;

-- Trade right-of-reply: reply_body only, on own reviews, displayed alongside.
create or replace function public.reply_to_review(p_review_id uuid, p_reply text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.reviews r
  set reply_body = p_reply, reply_at = now(), updated_at = now()
  where r.id = p_review_id
    and public.is_business_owner(r.trade_business_id);
  if not found then
    raise exception 'not your review to reply to';
  end if;
end;
$$;

-- Admin moderation: removal only for ACL-legitimate reasons, always logged.
create or replace function public.moderate_review(
  p_review_id uuid,
  p_status public.moderation_status,
  p_reason text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'moderation is an admin action';
  end if;
  update public.reviews
  set moderation_status = p_status,
      published = (p_status = 'live'),
      updated_at = now()
  where id = p_review_id;
  if not found then
    raise exception 'review not found';
  end if;
  insert into public.moderation_log (review_id, moderator_id, action, reason)
  values (p_review_id, auth.uid(), p_status::text, p_reason);
  perform public.log_audit('review_moderated', 'reviews', p_review_id,
    jsonb_build_object('status', p_status, 'reason', p_reason));
end;
$$;

-- fix_review insert path uses homeowner_id from auth in create_review; keep
-- direct table writes closed by having no insert/update policies.
