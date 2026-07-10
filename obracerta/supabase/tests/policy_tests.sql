-- RLS and atomicity policy suite (Section 13.1-13.3). Runs via
-- supabase/tests/run-policy-tests.sh against a shadow Postgres with the
-- auth shim applied. Every block raises on failure; a clean exit means pass.

\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- Fixtures (superuser context; RLS bypassed by design here)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'homeowner.a@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'homeowner.b@example.com'),
  ('33333333-3333-3333-3333-333333333333', 'trade.c@example.com'),
  ('44444444-4444-4444-4444-444444444444', 'trade.d@example.com'),
  ('55555555-5555-5555-5555-555555555555', 'admin.e@example.com'),
  ('66666666-6666-6666-6666-666666666666', 'trade.f@example.com'),
  ('77777777-7777-7777-7777-777777777777', 'trade.g@example.com');

insert into public.profiles (id, role, display_name, region_state, phone) values
  ('11111111-1111-1111-1111-111111111111', 'homeowner', 'Homeowner A', 'ACT', '0400000001'),
  ('22222222-2222-2222-2222-222222222222', 'homeowner', 'Homeowner B', 'NSW', '0400000002'),
  ('33333333-3333-3333-3333-333333333333', 'trade', 'Trade C', 'ACT', '0400000003'),
  ('44444444-4444-4444-4444-444444444444', 'trade', 'Trade D', 'ACT', '0400000004'),
  ('55555555-5555-5555-5555-555555555555', 'admin', 'Admin E', 'ACT', null),
  ('66666666-6666-6666-6666-666666666666', 'trade', 'Trade F', 'ACT', null),
  ('77777777-7777-7777-7777-777777777777', 'trade', 'Trade G', 'ACT', null);

insert into public.trade_businesses (id, owner_profile_id, business_name, abn, trade_categories, visibility) values
  ('aaaa0000-0000-0000-0000-00000000000c', '33333333-3333-3333-3333-333333333333', 'C Tiling', '51824753556', array['tiler'], true),
  ('aaaa0000-0000-0000-0000-00000000000d', '44444444-4444-4444-4444-444444444444', 'D Plumbing', '53004085616', array['plumber'], true),
  ('aaaa0000-0000-0000-0000-00000000000f', '66666666-6666-6666-6666-666666666666', 'F Carpentry', '51824753556', array['carpenter'], true),
  ('aaaa0000-0000-0000-0000-00000000000e', '77777777-7777-7777-7777-777777777777', 'G Painting', '53004085616', array['painter'], true);

insert into public.projects (id, homeowner_id, project_type, status) values
  ('bbbb0000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'bathroom', 'scoped'),
  ('bbbb0000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'kitchen', 'draft');

insert into public.scopes (id, project_id, version, scope_json) values
  ('cccc0000-0000-0000-0000-000000000001', 'bbbb0000-0000-0000-0000-000000000001', 1, '{"schema_version":1}'::jsonb);

-- ---------------------------------------------------------------------------
-- 1. anon cannot read or write protected tables
-- ---------------------------------------------------------------------------
begin;
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.profiles;
  if n <> 0 then raise exception 'TEST FAIL: anon can read profiles (%)', n; end if;
  select count(*) into n from public.projects;
  if n <> 0 then raise exception 'TEST FAIL: anon can read projects'; end if;
  select count(*) into n from public.briefs;
  if n <> 0 then raise exception 'TEST FAIL: anon can read briefs'; end if;
  select count(*) into n from public.audit_log;
  if n <> 0 then raise exception 'TEST FAIL: anon can read audit_log'; end if;
  begin
    insert into public.projects (homeowner_id, project_type)
    values ('11111111-1111-1111-1111-111111111111', 'bathroom');
    raise exception 'TEST FAIL: anon can insert projects';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- anon CAN read visible directory listings and current benchmarks
begin;
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.trade_businesses where visibility;
  if n < 4 then raise exception 'TEST FAIL: anon cannot browse visible trade listings'; end if;
  select count(*) into n from public.current_benchmark_rates;
  if n < 30 then raise exception 'TEST FAIL: anon cannot read current benchmark rates (%)', n; end if;
end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 2. user A cannot read user B's rows; owners read their own
-- ---------------------------------------------------------------------------
begin;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.projects;
  if n <> 1 then raise exception 'TEST FAIL: homeowner A should see exactly own project, saw %', n; end if;
  select count(*) into n from public.profiles where id = '22222222-2222-2222-2222-222222222222';
  if n <> 0 then raise exception 'TEST FAIL: A can read B profile'; end if;
  begin
    update public.projects set status = 'archived'
    where id = 'bbbb0000-0000-0000-0000-000000000002';
    if found then raise exception 'TEST FAIL: A updated B project'; end if;
  end;
end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 3. brief flow: send (max 3 atomic), respond, metering, contact reveal
-- ---------------------------------------------------------------------------
begin;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', true);
set local role authenticated;
do $$
begin
  -- 4 recipients must be rejected atomically
  begin
    perform public.send_brief(
      'bbbb0000-0000-0000-0000-000000000001',
      'cccc0000-0000-0000-0000-000000000001',
      'hello',
      array[
        'aaaa0000-0000-0000-0000-00000000000c',
        'aaaa0000-0000-0000-0000-00000000000d',
        'aaaa0000-0000-0000-0000-00000000000f',
        'aaaa0000-0000-0000-0000-00000000000e'
      ]::uuid[]);
    raise exception 'TEST FAIL: brief accepted 4 recipients';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- Committed brief for downstream tests
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', false);
set role authenticated;
select set_config('test.brief_id', public.send_brief(
  'bbbb0000-0000-0000-0000-000000000001',
  'cccc0000-0000-0000-0000-000000000001',
  'Bathroom reno per attached scope',
  array['aaaa0000-0000-0000-0000-00000000000c','aaaa0000-0000-0000-0000-00000000000d']::uuid[]
)::text, false);
reset role;
select set_config('request.jwt.claims', '', false);

-- B cannot send a brief for A's project
begin;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.send_brief(
      'bbbb0000-0000-0000-0000-000000000001',
      'cccc0000-0000-0000-0000-000000000001',
      'x',
      array['aaaa0000-0000-0000-0000-00000000000c']::uuid[]);
    raise exception 'TEST FAIL: B sent brief on A project';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- Trade C: sees the brief + scope, but NOT homeowner contact pre-reveal
begin;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.briefs where id = current_setting('test.brief_id')::uuid;
  if n <> 1 then raise exception 'TEST FAIL: recipient trade cannot see brief'; end if;
  select count(*) into n from public.scopes where id = 'cccc0000-0000-0000-0000-000000000001';
  if n <> 1 then raise exception 'TEST FAIL: recipient trade cannot see scope'; end if;
  select count(*) into n from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if n <> 0 then raise exception 'TEST FAIL: trade can read homeowner profile pre-reveal'; end if;
  select count(*) into n from public.get_brief_contact(current_setting('test.brief_id')::uuid);
  if n <> 0 then raise exception 'TEST FAIL: contact revealed before acceptance'; end if;
end $$;
rollback;

-- Trade G (not a recipient) sees nothing
begin;
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.briefs;
  if n <> 0 then raise exception 'TEST FAIL: non-recipient trade sees briefs'; end if;
  select count(*) into n from public.scopes;
  if n <> 0 then raise exception 'TEST FAIL: non-recipient trade sees scopes'; end if;
end $$;
rollback;

-- Trade C quotes (committed; free tier usage 1)
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', false);
set role authenticated;
select public.respond_to_brief(
  (select id from public.brief_recipients
   where brief_id = current_setting('test.brief_id')::uuid and trade_business_id = 'aaaa0000-0000-0000-0000-00000000000c'),
  'quote', 1500000, 2500000, 'Can start in 3 weeks');
reset role;
select set_config('request.jwt.claims', '', false);

-- Free-tier metering: 2 responses allowed, 3rd blocked (atomic quota)
begin;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
set local role authenticated;
do $$
begin
  if not public.consume_brief_response('aaaa0000-0000-0000-0000-00000000000c') then
    raise exception 'TEST FAIL: second free response should be allowed';
  end if;
  if public.consume_brief_response('aaaa0000-0000-0000-0000-00000000000c') then
    raise exception 'TEST FAIL: third free response should be blocked';
  end if;
end $$;
rollback;

-- Homeowner accepts C's quote -> contact reveal for C only, logged
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', false);
set role authenticated;
select public.accept_quote(
  current_setting('test.brief_id')::uuid,
  (select id from public.brief_recipients
   where brief_id = current_setting('test.brief_id')::uuid and trade_business_id = 'aaaa0000-0000-0000-0000-00000000000c'));
reset role;
select set_config('request.jwt.claims', '', false);

begin;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
set local role authenticated;
do $$
declare v_phone text;
begin
  select phone into v_phone from public.get_brief_contact(current_setting('test.brief_id')::uuid);
  if v_phone is distinct from '0400000001' then
    raise exception 'TEST FAIL: accepted trade cannot read contact';
  end if;
end $$;
rollback;

begin;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.get_brief_contact(current_setting('test.brief_id')::uuid);
  if n <> 0 then raise exception 'TEST FAIL: non-accepted trade got contact'; end if;
end $$;
rollback;

-- Reveal event must be in the audit log (admin-readable)
begin;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555"}', true);
set local role authenticated;
do $$
declare n int;
begin
  select count(*) into n from public.audit_log where action = 'contact_revealed';
  if n <> 1 then raise exception 'TEST FAIL: contact reveal not audited'; end if;
end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 4. reviews: engagement-gated; right-of-reply; moderation logged
-- ---------------------------------------------------------------------------
-- B (no engagement) cannot review C
begin;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.create_review(current_setting('test.brief_id')::uuid, 'aaaa0000-0000-0000-0000-00000000000c', 1, 'never used them');
    raise exception 'TEST FAIL: review without engagement accepted';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- A (accepted engagement) can leave a NEGATIVE review and it publishes
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', false);
set role authenticated;
select set_config('test.review_id', public.create_review(current_setting('test.brief_id')::uuid, 'aaaa0000-0000-0000-0000-00000000000c', 2, 'Work was late and messy.')::text, false);
reset role;
select set_config('request.jwt.claims', '', false);

begin;
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.reviews where id = current_setting('test.review_id')::uuid and rating = 2;
  if n <> 1 then raise exception 'TEST FAIL: negative review not publicly visible'; end if;
end $$;
rollback;

-- Trade C replies; trade D cannot
begin;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
set local role authenticated;
do $$
begin
  perform public.reply_to_review(current_setting('test.review_id')::uuid, 'We acknowledge the delay; weather held up waterproofing.');
end $$;
rollback;

begin;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.reply_to_review(current_setting('test.review_id')::uuid, 'not mine');
    raise exception 'TEST FAIL: wrong trade replied to review';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- Non-admin cannot moderate; admin can, and it is logged
begin;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.moderate_review(current_setting('test.review_id')::uuid, 'removed_policy', 'trade wants it hidden');
    raise exception 'TEST FAIL: non-admin moderated a review';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

begin;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555"}', true);
set local role authenticated;
do $$
declare n int;
begin
  perform public.moderate_review(current_setting('test.review_id')::uuid, 'flagged', 'reported for review under ACL policy');
  select count(*) into n from public.moderation_log where review_id = current_setting('test.review_id')::uuid;
  if n <> 1 then raise exception 'TEST FAIL: moderation not logged'; end if;
end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 5. data-integrity guards
-- ---------------------------------------------------------------------------
begin;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444"}', true);
set local role authenticated;
do $$
begin
  -- invalid ABN rejected at DB level
  begin
    update public.trade_businesses set abn = '11111111111'
    where id = 'aaaa0000-0000-0000-0000-00000000000d';
    raise exception 'TEST FAIL: invalid ABN accepted';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
  -- self-verification blocked
  begin
    update public.trade_businesses set licence_status = 'verified'
    where id = 'aaaa0000-0000-0000-0000-00000000000d';
    raise exception 'TEST FAIL: trade self-verified licence';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- role escalation blocked for JWT users
begin;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
set local role authenticated;
do $$
begin
  begin
    update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';
    raise exception 'TEST FAIL: user self-escalated to admin';
  exception when others then
    if sqlerrm like 'TEST FAIL%' then raise; end if;
  end;
end $$;
rollback;

-- rate limiting: 5/hour on scope generation
begin;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
set local role authenticated;
do $$
declare i int;
begin
  for i in 1..5 loop
    if not public.consume_rate_limit('generate_scope', 5, interval '1 hour') then
      raise exception 'TEST FAIL: rate limit tripped early at %', i;
    end if;
  end loop;
  if public.consume_rate_limit('generate_scope', 5, interval '1 hour') then
    raise exception 'TEST FAIL: rate limit did not trip at 6';
  end if;
end $$;
rollback;

select 'policy suite complete' as status;
