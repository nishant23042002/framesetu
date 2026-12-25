-- pgTAP: the creator subscription. Only an approved creator with a paid period is on the public view; a payment
-- can be recorded only by the server and only once; a renewal continues from the old end; a browser cannot
-- give itself a subscription. Run with: pnpm db:test
begin;
select plan(13);

insert into auth.users (instance_id, id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
                        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   '910000091001', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Paid creator"}', now(), now(), '', '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   '910000091002', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Other creator"}', now(), now(), '', '', '', '', '', '', '', '');

insert into public.creators (id, user_id, type, business_name, slug, status, approved_at)
values
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'individual', 'Paid Test Studio', 'paid-test-studio', 'approved', now()),
  ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'individual', 'Other Test Studio', 'other-test-studio', 'approved', now());

-- Approved by the team but nothing paid: not on the website.
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000001'),
  0,
  'approved without a paid period: not public'
);

insert into public.subscription_payments (id, creator_id, amount_minor, months, provider)
values ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 99900, 1, 'test');

select isnt(
  public.record_subscription_payment('d0000000-0000-4000-8000-000000000001', 'pay_one'),
  null,
  'recording a payment returns the new end date'
);
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000001'),
  1,
  'approved and paid: public'
);
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000002'),
  0,
  'approved but another creator paid: still not public'
);
select matches(
  (select receipt_no from public.subscription_payments where id = 'd0000000-0000-4000-8000-000000000001'),
  '^FS-[0-9]{4}-[0-9]{6}$',
  'a paid payment gets a receipt number'
);

-- Recording the same payment twice changes nothing.
select lives_ok(
  $$select public.record_subscription_payment('d0000000-0000-4000-8000-000000000001', 'pay_one')$$,
  'recording the same payment twice is safe'
);
select is(
  (select count(*)::int from public.creator_subscriptions where creator_id = 'c0000000-0000-4000-8000-000000000001'),
  1,
  '... and does not add a second period'
);

-- A renewal starts where the paid period ends.
insert into public.subscription_payments (id, creator_id, amount_minor, months, provider)
values ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 99900, 1, 'test');
select public.record_subscription_payment('d0000000-0000-4000-8000-000000000002', 'pay_two');
select is(
  (select (select min(ends_at) from public.creator_subscriptions where creator_id = 'c0000000-0000-4000-8000-000000000001')
        = (select max(starts_at) from public.creator_subscriptions where creator_id = 'c0000000-0000-4000-8000-000000000001')),
  true,
  'a renewal continues from the end of the current period'
);

-- When the period has run out the creator drops off the website again.
update public.creator_subscriptions
   set starts_at = starts_at - interval '3 months', ends_at = ends_at - interval '3 months'
 where creator_id = 'c0000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000001'),
  0,
  'a lapsed subscription is not public'
);

-- Browsers: read your own, write nothing.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.subscription_payments),
  2,
  'a creator reads their own payments, and only theirs'
);
select throws_ok(
  $$insert into public.subscription_payments (creator_id, amount_minor, months, provider, status, paid_at, receipt_no)
    values ('c0000000-0000-4000-8000-000000000001', 99900, 12, 'test', 'paid', now(), 'FS-FAKE')$$,
  '42501', null, 'a creator cannot write a payment'
);
select throws_ok(
  $$select public.record_subscription_payment('d0000000-0000-4000-8000-000000000002', 'pay_x')$$,
  '42501', null, 'a creator cannot record a payment'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select count(*) from public.subscription_payments$$,
  '42501', null, 'a visitor cannot read payments'
);

select finish();
rollback;
