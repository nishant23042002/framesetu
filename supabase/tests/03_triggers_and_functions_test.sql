-- pgTAP: the triggers and functions behind the access rules.
--   profile on sign-up and kept in step; demo data refused in production; audit log append-only
--   (even for the database owner); at most 3 recipients; the creator status machine; the rate-limit
--   function; submit for approval; the demo purge.
-- Run with: pnpm db:test   (supabase test db)
begin;
select * from no_plan();

create function pg_temp.mk_user(p_id uuid, p_phone text, p_email text default null) returns void
language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, phone, phone_confirmed_at, email, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_phone, null, p_email, null,
    '{}', '{}', now(), now(), '', '', '', '', '', '', '', ''
  )
$$;

-- 1. A profile is created when someone signs up --------------------------------------------------
select pg_temp.mk_user('10000000-0000-4000-8000-000000000001', '919111111101');
select is(
  (select phone_e164 from public.profiles where id = '10000000-0000-4000-8000-000000000001'),
  '+919111111101',
  'sign-up: a profile is created with the phone in E.164 form'
);
select is(
  (select phone_verified_at from public.profiles where id = '10000000-0000-4000-8000-000000000001'),
  null,
  'sign-up: the phone is not verified until the code is entered'
);
select is(
  (select array_agg(role::text order by role::text) from public.user_roles where user_id = '10000000-0000-4000-8000-000000000001'),
  array['customer'],
  'sign-up: the new person is a customer and nothing else'
);

update auth.users set phone_confirmed_at = now() where id = '10000000-0000-4000-8000-000000000001';
select isnt(
  (select phone_verified_at from public.profiles where id = '10000000-0000-4000-8000-000000000001'),
  null,
  'sign-up: confirming the phone marks the profile verified'
);

select pg_temp.mk_user('10000000-0000-4000-8000-000000000002', null, 'Someone@Test.Example');
select is(
  (select email from public.profiles where id = '10000000-0000-4000-8000-000000000002'),
  'someone@test.example',
  'sign-up by email: the profile keeps the email in lower case and has no phone'
);
select is(
  (select phone_e164 from public.profiles where id = '10000000-0000-4000-8000-000000000002'),
  null,
  'sign-up by email: the number stays empty (not verified)'
);

-- 2. Creators: the status machine, role grant ----------------------------------------------------
select pg_temp.mk_user('10000000-0000-4000-8000-000000000003', '919111111103', 'c3@test.example');
insert into public.creators (id, user_id, type, business_name, slug)
values ('c3000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'individual', 'Creator Three', 'creator-three');
select is(
  (select count(*)::int from public.user_roles where user_id = '10000000-0000-4000-8000-000000000003' and role = 'creator'),
  1,
  'creator: a creator profile grants the creator role'
);
select is(
  (select status::text from public.creators where id = 'c3000000-0000-4000-8000-000000000003'),
  'draft',
  'creator: starts as a draft'
);
-- (As the database owner, the machine is not enforced: it is for people. Check it as a signed-in admin.)
select pg_temp.mk_user('10000000-0000-4000-8000-000000000009', '919111111109');
insert into public.user_roles (user_id, role) values ('10000000-0000-4000-8000-000000000009', 'admin');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "10000000-0000-4000-8000-000000000009", "role": "authenticated"}', true);
select throws_ok(
  $$update public.creators set status = 'approved' where id = 'c3000000-0000-4000-8000-000000000003'$$,
  '23514', 'A creator cannot move from draft to approved', 'status machine: draft cannot jump to approved, even for an admin'
);
select throws_ok(
  $$update public.creators set status = 'suspended' where id = 'c3000000-0000-4000-8000-000000000003'$$,
  '23514', 'A creator cannot move from draft to suspended', 'status machine: draft cannot be suspended'
);
reset role;

-- 3. At most 3 recipients per enquiry (also for the server) --------------------------------------
select pg_temp.mk_user('20000000-0000-4000-8000-000000000001', '919222222201');   -- customer
insert into public.enquiries (id, customer_user_id, first_name)
values ('e0000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Test');
do $$
declare
  i integer;
  v_uid uuid;
begin
  for i in 1..4 loop
    v_uid := ('20000000-0000-4000-8000-00000000010' || i)::uuid;
    perform pg_temp.mk_user(v_uid, '91922222' || lpad(i::text, 4, '0'));
    insert into public.creators (id, user_id, type, business_name, slug, status, approved_at)
    values (('c2000000-0000-4000-8000-00000000010' || i)::uuid, v_uid, 'individual', 'Limit creator ' || i, 'limit-creator-' || i, 'approved', now());
  end loop;
end
$$;
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e0000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000101')$$, 'recipients: first creator');
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e0000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000102')$$, 'recipients: second creator');
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e0000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000103')$$, 'recipients: third creator');
select throws_ok(
  $$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e0000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000104')$$,
  '23514', 'An enquiry can go to at most 3 creators', 'recipients: the fourth creator is refused'
);
select is(
  (select count(*)::int from pg_constraint where conrelid = 'public.enquiry_recipients'::regclass and contype = 'u'),
  1,
  'recipients: one creator can be named only once per enquiry (unique key)'
);
select is(
  (select count(*)::int from public.enquiry_recipients where enquiry_id = 'e0000000-0000-4000-8000-000000000001' and expires_at is not null and expires_at > now() + interval '71 hours' and expires_at < now() + interval '73 hours'),
  3,
  'recipients: each gets a 72-hour expiry'
);
select is(
  (select count(*)::int from public.enquiry_recipients where enquiry_id = 'e0000000-0000-4000-8000-000000000001' and remind_12h_at is not null and remind_24h_at is not null),
  3,
  'recipients: reminders at 12 and 24 hours are set'
);
select is(
  (select phone_verified from public.enquiries where id = 'e0000000-0000-4000-8000-000000000001'),
  false,
  'enquiry: the number counts as verified only when the account phone is confirmed'
);

-- 4. Demo data is refused in production -----------------------------------------------------------
select pg_temp.mk_user('30000000-0000-4000-8000-000000000001', '919333333301');
select lives_ok(
  $$insert into public.creators (user_id, type, business_name, slug, is_demo, status, approved_at) values ('30000000-0000-4000-8000-000000000001', 'individual', 'Demo allowed here', 'demo-ok', true, 'approved', now())$$,
  'demo: a flagged demo creator can be created when the environment is not production'
);
update public.app_settings set value = '"production"' where key = 'environment';
select is(public.app_env(), 'production', 'demo: the environment now reads production');
select pg_temp.mk_user('30000000-0000-4000-8000-000000000002', '919333333302');
select throws_ok(
  $$insert into public.creators (user_id, type, business_name, slug, is_demo) values ('30000000-0000-4000-8000-000000000002', 'individual', 'Demo refused', 'demo-no', true)$$,
  '23514', 'Demo data is not allowed when the environment is production', 'demo: a demo creator is refused in production'
);
select throws_ok(
  $$update public.profiles set is_demo = true where id = '30000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'demo: a demo account is refused in production'
);
select throws_ok(
  $$insert into public.dev_outbox (channel, recipient, code) values ('sms', '+919000000000', '123456')$$,
  '23514', 'The developer outbox is not available in production', 'demo: the developer outbox refuses codes in production'
);
select is(
  (select count(*)::int from public.public_creators where slug = 'demo-ok'),
  0,
  'demo: even a demo row that got in is hidden from visitors in production'
);
select lives_ok(
  $$insert into public.creators (user_id, type, business_name, slug) values ('30000000-0000-4000-8000-000000000002', 'individual', 'Real creator', 'real-ok')$$,
  'demo: a real creator can still be created in production'
);
update public.app_settings set value = '"local"' where key = 'environment';
select is(public.app_env(), 'local', 'demo: environment back to local for the rest of this test');
select lives_ok(
  $$insert into public.dev_outbox (channel, recipient, code) values ('sms', '+919000000000', '123456')$$,
  'dev outbox: accepts a code outside production'
);

-- 5. The audit log is append only, even for the owner ---------------------------------------------
select ok((select count(*) from public.audit_log) > 0, 'audit: changes to sensitive tables were logged');
select throws_ok($$update public.audit_log set action = 'tampered'$$, '42501', 'audit_log is append-only', 'audit: update is refused for the owner too');
select throws_ok($$delete from public.audit_log$$, '42501', 'audit_log is append-only', 'audit: delete is refused for the owner too');
select throws_ok($$truncate public.audit_log$$, '42501', 'audit_log is append-only', 'audit: truncate is refused for the owner too');
select lives_ok($$insert into public.audit_log (action) values ('manual note')$$, 'audit: appending is fine');

-- 6. check_rate_limit ----------------------------------------------------------------------------
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), true, 'rate limit: use 1 of 3');
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), true, 'rate limit: use 2 of 3');
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), true, 'rate limit: use 3 of 3');
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), false, 'rate limit: use 4 is refused');
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), false, 'rate limit: stays refused');
select is(public.check_rate_limit('test:other', 3, interval '1 hour'), true, 'rate limit: another bucket is independent');
select lives_ok($$select public.clear_rate_limit('test:bucket')$$, 'rate limit: a bucket can be cleared');
select is(public.check_rate_limit('test:bucket', 3, interval '1 hour'), true, 'rate limit: allowed again after clearing');
select throws_ok($$select public.check_rate_limit('', 3, interval '1 hour')$$, '22023', null, 'rate limit: an empty bucket name is refused');
select throws_ok($$select public.check_rate_limit('x', 0, interval '1 hour')$$, '22023', null, 'rate limit: a limit below 1 is refused');
set local role anon;
select throws_ok($$select public.check_rate_limit('x', 3, interval '1 hour')$$, '42501', null, 'rate limit: a visitor cannot call it');
reset role;
set local role authenticated;
select throws_ok($$select public.check_rate_limit('x', 3, interval '1 hour')$$, '42501', null, 'rate limit: a signed-in person cannot call it');
reset role;

-- 7. Submit for approval ------------------------------------------------------------------------
select pg_temp.mk_user('40000000-0000-4000-8000-000000000001', '919444444401', 'submit@test.example');
insert into public.creators (id, user_id, type, business_name, slug)
values ('c4000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'individual', 'Submit Test', 'submit-test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "40000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select throws_ok($$select public.submit_creator_for_approval()$$, '23514', 'Verify your mobile number and your email first', 'submit: needs a verified phone and email');
reset role;

update auth.users set phone_confirmed_at = now(), email_confirmed_at = now() where id = '40000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "40000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select throws_ok($$select public.submit_creator_for_approval()$$, '23514', 'Accept the rights declaration first', 'submit: needs the rights declaration');
select lives_ok($$update public.creators set rights_declared_at = now(), rights_text_version = 'test-1' where id = 'c4000000-0000-4000-8000-000000000001'$$, 'submit: a creator can accept the rights declaration');
select throws_ok($$select public.submit_creator_for_approval()$$, '23514', 'Add at least 8 portfolio items (you have 0)', 'submit: needs at least 8 portfolio items');
reset role;
insert into public.portfolio_items (creator_id, kind, video_provider, video_id, video_url, alt_text, moderation_status)
values ('c4000000-0000-4000-8000-000000000001', 'video', 'youtube', 'aaaaaaaaaaa', 'https://www.youtube.com/watch?v=aaaaaaaaaaa', 'A test film', 'pending');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "40000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select throws_ok($$select public.submit_creator_for_approval()$$, '23514', 'Add at least 8 portfolio items (you have 0)', 'submit: video links do not count as photos');
reset role;

insert into public.portfolio_items (creator_id, kind, original_path, moderation_status)
select 'c4000000-0000-4000-8000-000000000001', 'image', 'private/s-' || g, 'pending' from generate_series(1, 8) g;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "40000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select is(public.submit_creator_for_approval()::text, 'pending', 'submit: with everything in place the profile goes to pending');
select throws_ok($$select public.submit_creator_for_approval()$$, '23514', null, 'submit: a pending profile cannot be submitted again');
reset role;
select is((select status::text from public.creators where id = 'c4000000-0000-4000-8000-000000000001'), 'pending', 'submit: the creator is now pending');

-- 8. The demo purge ---------------------------------------------------------------------------------
select pg_temp.mk_user('50000000-0000-4000-8000-000000000001', '919555555501');
update public.profiles set is_demo = true where id = '50000000-0000-4000-8000-000000000001';
insert into public.creators (id, user_id, type, business_name, slug, status, is_demo, approved_at)
values ('c5000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'individual', 'Purge Me', 'purge-me', 'approved', true, now());
select is((select count(*)::int from public.creators where is_demo and id = 'c5000000-0000-4000-8000-000000000001'), 1, 'purge: a demo creator exists');
select lives_ok($$select public.purge_demo_data()$$, 'purge: the purge function runs');
select is((select count(*)::int from public.creators where is_demo), 0, 'purge: no demo creator is left');
select is((select count(*)::int from public.profiles where is_demo), 0, 'purge: no demo account is left');
select is((select count(*)::int from auth.users where id = '50000000-0000-4000-8000-000000000001'), 0, 'purge: the demo sign-in account is gone too');
select is(
  (select count(*)::int from public.creators where slug in ('creator-three', 'submit-test')),
  2,
  'purge: real (non-demo) creators are untouched'
);
select ok((select count(*) from public.audit_log where action = 'purge demo data') >= 1, 'purge: the purge is written to the audit log');

-- 9. Quote rules for the server too ------------------------------------------------------------------
select throws_ok(
  $$insert into public.quotes (recipient_id, amount_minor, valid_until) select id, 1, now() + interval '1 day' from public.enquiry_recipients where enquiry_id = 'e0000000-0000-4000-8000-000000000001' limit 1$$,
  '23514', 'Accept the enquiry before sending a quote', 'quote: not before the creator accepts (even from the server)'
);
update public.enquiry_recipients set status = 'accepted'
 where enquiry_id = 'e0000000-0000-4000-8000-000000000001' and creator_id = 'c2000000-0000-4000-8000-000000000101';
select isnt(
  (select contact_unlocked_at from public.enquiry_recipients where enquiry_id = 'e0000000-0000-4000-8000-000000000001' and creator_id = 'c2000000-0000-4000-8000-000000000101'),
  null,
  'accept: unlocks the contact details'
);
select is(
  (select contact_unlocked_at from public.enquiry_recipients where enquiry_id = 'e0000000-0000-4000-8000-000000000001' and creator_id = 'c2000000-0000-4000-8000-000000000102'),
  null,
  'accept: other recipients stay locked'
);

select * from finish();
rollback;
