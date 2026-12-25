-- pgTAP: every cell of the access table in docs/BLUEPRINT-TECHNICAL.md section 2.2.
-- Four kinds of person: visitor (anon), customer, creator, admin. Each block below switches to that
-- person the way the web API does (a database role plus the signed-in user's id) and tries things.
-- Run with: pnpm db:test   (supabase test db)
begin;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- Fixtures. Made as the database owner, then everything is rolled back at the end.
-- ---------------------------------------------------------------------------------------------
create function pg_temp.mk_user(p_id uuid, p_phone text, p_email text default null) returns void
language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, phone, phone_confirmed_at, email, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_phone, now(), p_email, case when p_email is not null then now() end,
    '{}', '{}', now(), now(), '', '', '', '', '', '', '', ''
  )
$$;

-- people: two customers, four approved creators (A to D), one pending creator (P), one admin
select pg_temp.mk_user('11111111-1111-4111-8111-111111111111', '919000000011');                      -- customer 1
select pg_temp.mk_user('22222222-2222-4222-8222-222222222222', '919000000012');                      -- customer 2
select pg_temp.mk_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '919000000021', 'a@test.example');   -- creator A
select pg_temp.mk_user('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '919000000022', 'b@test.example');   -- creator B
select pg_temp.mk_user('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '919000000023');                      -- creator C
select pg_temp.mk_user('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '919000000024');                      -- creator D
select pg_temp.mk_user('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', '919000000025');                      -- creator P (pending)
select pg_temp.mk_user('99999999-9999-4999-8999-999999999999', '919000000026');                      -- person with no creator profile yet
select pg_temp.mk_user('ffffffff-ffff-4fff-8fff-ffffffffffff', '919000000099', 'admin@test.example'); -- admin
insert into public.user_roles (user_id, role)
values ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'admin'), ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'verifier');

-- creators
insert into public.creators (id, user_id, type, business_name, slug, status, contact_email, whatsapp_e164, whatsapp_consent_at, approved_at)
values
  ('ca000000-0000-4000-8000-00000000000a', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'individual', 'Test Creator A', 'test-a', 'approved', 'a@test.example', '+919000000021', now(), now()),
  ('ca000000-0000-4000-8000-00000000000b', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'studio',     'Test Creator B', 'test-b', 'approved', 'b@test.example', null, null, now()),
  ('ca000000-0000-4000-8000-00000000000c', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'individual', 'Test Creator C', 'test-c', 'approved', null, null, null, now()),
  ('ca000000-0000-4000-8000-00000000000d', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'individual', 'Test Creator D', 'test-d', 'approved', null, null, null, now()),
  ('ca000000-0000-4000-8000-0000000000e0', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'individual', 'Test Creator P', 'test-p', 'pending',  null, null, null, null);

-- The four approved creators have a paid month (an approved creator without one is not public).
insert into public.subscription_payments (id, creator_id, amount_minor, provider, status, paid_at, receipt_no)
select gen_random_uuid(), id, 99900, 'test', 'paid', now(), 'FS-TEST-' || right(id::text, 6)
from public.creators where slug in ('test-a', 'test-b', 'test-c', 'test-d');
insert into public.creator_subscriptions (creator_id, payment_id, starts_at, ends_at)
select p.creator_id, p.id, now() - interval '1 day', now() + interval '30 days' from public.subscription_payments p
where p.receipt_no like 'FS-TEST-%';  -- only this test's rows: a used local database has payments of its own

-- A's work: an album, one approved photo, one pending photo, a package (active and hidden), an area
insert into public.albums (id, creator_id, title) values
  ('a1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a', 'Album A1');
insert into public.portfolio_items (id, album_id, creator_id, kind, original_path, alt_text, moderation_status) values
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a', 'image', 'private/a-1.jpg', 'A bride laughing', 'approved'),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a', 'image', 'private/a-2.jpg', 'Waiting for review', 'pending'),
  ('b1000000-0000-4000-8000-000000000003', null, 'ca000000-0000-4000-8000-00000000000b', 'image', 'private/b-1.jpg', 'B pending', 'pending');
insert into public.packages (id, creator_id, name, price_minor, active) values
  ('c1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a', 'A package', 1000000, true),
  ('c1000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-00000000000a', 'A hidden package', 2000000, false),
  ('c1000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-00000000000b', 'B package', 3000000, true);
insert into public.creator_areas (creator_id, location_id, is_primary)
select 'ca000000-0000-4000-8000-00000000000a', id, true from public.locations where slug = 'alibag';
insert into public.availability_blocks (creator_id, date_from, date_to, note)
values ('ca000000-0000-4000-8000-00000000000a', current_date + 10, current_date + 12, 'private reason');

-- two enquiries: E1 by customer 1 (to A and B), E2 by customer 2 (to C)
insert into public.enquiries (id, customer_user_id, first_name, full_name, email, whatsapp_e164) values
  ('e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Priya', 'Priya Customer One', 'priya@test.example', '+919000000011'),
  ('e2000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Rahul', 'Rahul Customer Two', null, null);
insert into public.enquiry_recipients (enquiry_id, creator_id) values
  ('e1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a'),
  ('e1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000b'),
  ('e2000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-00000000000c');
-- B accepts and quotes (as the server); A has not answered yet
update public.enquiry_recipients set status = 'accepted'
 where enquiry_id = 'e1000000-0000-4000-8000-000000000001' and creator_id = 'ca000000-0000-4000-8000-00000000000b';
insert into public.quotes (recipient_id, amount_minor, valid_until)
select id, 5000000, now() + interval '7 days' from public.enquiry_recipients
 where enquiry_id = 'e1000000-0000-4000-8000-000000000001' and creator_id = 'ca000000-0000-4000-8000-00000000000b';

-- consent and a verification request
insert into public.consent_texts (kind, version, text) values ('enquiry_sharing', 'test-1', '{"en": "Test wording"}');
insert into public.consent_records (id, user_id, kind, text_version, text_hash) values
  ('c0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'enquiry_sharing', 'test-1', 'hash1'),
  ('c0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'enquiry_sharing', 'test-1', 'hash2');
insert into public.verification_requests (id, creator_id) values
  ('d1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-00000000000a'),
  ('d1000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-00000000000b');
insert into public.verification_checks (request_id, kind, private_notes)
values ('d1000000-0000-4000-8000-000000000001', 'id', 'secret verifier note');
insert into public.reports (id, target_type, target_id, reason)
values ('f0000000-0000-4000-8000-000000000001', 'creator', 'ca000000-0000-4000-8000-00000000000a', 'test');

-- =============================================================================================
-- VISITOR (not signed in)
-- =============================================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select is(
  (select count(*)::int from public.public_creators
    where id in ('ca000000-0000-4000-8000-00000000000a', 'ca000000-0000-4000-8000-00000000000b',
                 'ca000000-0000-4000-8000-00000000000c', 'ca000000-0000-4000-8000-00000000000d',
                 'ca000000-0000-4000-8000-0000000000e0')),
  4,
  'visitor: sees the four approved creators in public_creators, not the pending one'
);
select throws_ok('select * from public.creators', '42501', null, 'visitor: cannot read the creators table');
select throws_ok('select whatsapp_e164 from public.public_creators', '42703', null, 'visitor: public_creators has no whatsapp column');
select throws_ok('select contact_email from public.public_creators', '42703', null, 'visitor: public_creators has no email column');
select throws_ok('select status from public.public_creators', '42703', null, 'visitor: public_creators has no status column');
select throws_ok('select user_id from public.public_creators', '42703', null, 'visitor: public_creators has no user_id column');
select is(
  (select accepts_whatsapp from public.public_creators where id = 'ca000000-0000-4000-8000-00000000000a'),
  true,
  'visitor: can see that a creator accepts WhatsApp, but not the number'
);

select is(
  (select count(*)::int from public.public_portfolio_items where creator_id = 'ca000000-0000-4000-8000-00000000000a'),
  1,
  'visitor: sees approved portfolio items only'
);
select is(
  (select count(*)::int from public.public_portfolio_items where creator_id = 'ca000000-0000-4000-8000-00000000000b'),
  0,
  'visitor: does not see another creator''s pending item'
);
select throws_ok('select original_path from public.public_portfolio_items', '42703', null, 'visitor: no original file paths in the public view');
select throws_ok('select * from public.portfolio_items', '42501', null, 'visitor: cannot read the portfolio table');
select is((select count(*)::int from public.public_albums where creator_id = 'ca000000-0000-4000-8000-00000000000a'), 1, 'visitor: sees an album that has an approved item');
select is((select count(*)::int from public.public_packages where creator_id = 'ca000000-0000-4000-8000-00000000000a'), 1, 'visitor: sees active packages only');
select throws_ok('select * from public.packages', '42501', null, 'visitor: cannot read the packages table');
select is((select count(*)::int from public.public_creator_areas where creator_id = 'ca000000-0000-4000-8000-00000000000a'), 1, 'visitor: sees where a creator works');
select throws_ok('select note from public.public_availability_blocks', '42703', null, 'visitor: blocked dates have no private note');
select is((select count(*)::int from public.public_availability_blocks where creator_id = 'ca000000-0000-4000-8000-00000000000a'), 1, 'visitor: sees blocked dates');

select ok((select count(*) from public.services) = 25, 'visitor: reads the services');
select ok((select count(*) from public.styles) = 14, 'visitor: reads the styles');
select ok((select count(*) from public.public_categories) >= 0, 'visitor: reads public_categories (the hidden-when-thin rule applies)');
select throws_ok('select * from public.categories', '42501', null, 'visitor: reads categories through public_categories only');

select throws_ok('select * from public.enquiries', '42501', null, 'visitor: cannot read enquiries');
select throws_ok('select * from public.enquiry_recipients', '42501', null, 'visitor: cannot read enquiry recipients');
select throws_ok('select * from public.quotes', '42501', null, 'visitor: cannot read quotes');
select throws_ok('select * from public.creator_inbox', '42501', null, 'visitor: cannot read the creator inbox');
select throws_ok('select * from public.verification_requests', '42501', null, 'visitor: cannot read verification requests');
select throws_ok('select * from public.verification_checks', '42501', null, 'visitor: cannot read verification notes');
select throws_ok('select * from public.audit_log', '42501', null, 'visitor: cannot read the audit log');
select throws_ok('select * from public.consent_records', '42501', null, 'visitor: cannot read consent records');
select throws_ok('select * from public.profiles', '42501', null, 'visitor: cannot read profiles');
select throws_ok('select * from public.user_roles', '42501', null, 'visitor: cannot read roles');
select throws_ok('select * from public.app_settings', '42501', null, 'visitor: cannot read settings');
select throws_ok('select * from public.reports', '42501', null, 'visitor: cannot read reports');
select throws_ok('select * from public.rate_limits', '42501', null, 'visitor: cannot read rate limits');
select throws_ok('select * from public.dev_outbox', '42501', null, 'visitor: cannot read the dev outbox');
select throws_ok($$insert into public.enquiries (customer_user_id, first_name) values ('11111111-1111-4111-8111-111111111111', 'x')$$, '42501', null, 'visitor: cannot create an enquiry');
select throws_ok($$update public.services set sort = 99$$, '42501', null, 'visitor: cannot change the taxonomy');

reset role;

-- =============================================================================================
-- CUSTOMER 1
-- =============================================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

select is((select count(*)::int from public.public_creators where id in ('ca000000-0000-4000-8000-00000000000a', 'ca000000-0000-4000-8000-0000000000e0')), 1, 'customer: sees the same public creators as a visitor');
select is((select count(*)::int from public.creators), 0, 'customer: reads no rows of the creators table');
select is(
  (select count(*)::int from public.enquiries where id in ('e1000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002')),
  1,
  'customer: reads their own enquiry only'
);
select is(
  (select full_name from public.enquiries where id = 'e1000000-0000-4000-8000-000000000001'),
  'Priya Customer One',
  'customer: sees all of their own enquiry, including their full name'
);
select is(
  (select count(*)::int from public.enquiry_recipients where enquiry_id = 'e1000000-0000-4000-8000-000000000001'),
  2,
  'customer: sees which creators their enquiry went to and their status'
);
select is(
  (select count(*)::int from public.enquiry_recipients where enquiry_id = 'e2000000-0000-4000-8000-000000000002'),
  0,
  'customer: does not see where another customer''s enquiry went'
);
select is((select count(*)::int from public.quotes), 1, 'customer: sees the quote on their own enquiry (and none of other enquiries)');
select is((select count(*)::int from public.consent_records), 1, 'customer: reads their own consent record only');
select is((select count(*)::int from public.profiles), 1, 'customer: reads their own profile only');
select is((select count(*)::int from public.user_roles), 1, 'customer: reads their own roles only');
select is((select count(*)::int from public.audit_log), 0, 'customer: reads nothing in the audit log');
select is((select count(*)::int from public.app_settings), 0, 'customer: reads no settings');
select is((select count(*)::int from public.verification_checks), 0, 'customer: reads no verification notes');
select is((select count(*)::int from public.verification_requests), 0, 'customer: reads no verification requests');
select is((select count(*)::int from public.reports), 0, 'customer: reads no reports');
select is((select count(*)::int from public.creator_inbox), 0, 'customer: has an empty creator inbox');
select throws_ok('select * from public.rate_limits', '42501', null, 'customer: cannot read rate limits');
select throws_ok($$insert into public.user_roles (user_id, role) values ('11111111-1111-4111-8111-111111111111', 'admin')$$, '42501', null, 'customer: cannot make themselves an admin');
select throws_ok($$update public.profiles set phone_e164 = '+919999999999' where id = '11111111-1111-4111-8111-111111111111'$$, '42501', null, 'customer: cannot change their verified phone');
select lives_ok($$update public.profiles set full_name = 'Priya' where id = '11111111-1111-4111-8111-111111111111'$$, 'customer: can change their own name');
select throws_ok($$insert into public.enquiries (customer_user_id, first_name) values ('22222222-2222-4222-8222-222222222222', 'x')$$, '42501', null, 'customer: cannot create an enquiry as someone else');
select throws_ok($$insert into public.quotes (recipient_id, amount_minor, valid_until) select id, 1, now() + interval '1 day' from public.enquiry_recipients where creator_id = 'ca000000-0000-4000-8000-00000000000b' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$, '23514', null, 'customer: cannot write a quote (the quote is refused: the customer is not the creator who accepted)');
select throws_ok($$insert into public.portfolio_items (creator_id, kind, original_path) values ('ca000000-0000-4000-8000-00000000000a', 'image', 'x')$$, '42501', null, 'customer: cannot add to a creator''s portfolio');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'customer: cannot delete audit log rows');
select throws_ok($$insert into public.creators (user_id, type, business_name, slug, status) values ('11111111-1111-4111-8111-111111111111', 'individual', 'Sneaky', 'sneaky', 'approved')$$, '42501', null, 'customer: cannot create an already-approved creator profile');

-- sending an enquiry: up to 3 creators, only approved ones
select lives_ok(
  $$insert into public.enquiries (id, customer_user_id, first_name) values ('e3000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Priya')$$,
  'customer: can create their own enquiry'
);
select is(
  (select phone_e164 from public.enquiries where id = 'e3000000-0000-4000-8000-000000000003'),
  '+919000000011',
  'customer: the phone on an enquiry is always the verified account phone'
);
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e3000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-00000000000a')$$, 'customer: can send to creator 1');
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e3000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-00000000000b')$$, 'customer: can send to creator 2');
select lives_ok($$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e3000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-00000000000c')$$, 'customer: can send to creator 3');
select throws_ok(
  $$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e3000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-00000000000d')$$,
  '23514', 'An enquiry can go to at most 3 creators', 'customer: a fourth creator is refused'
);
select throws_ok(
  $$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e1000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-0000000000e0')$$,
  '23514', null, 'customer: cannot send to a creator who is not approved'
);
select throws_ok(
  $$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e2000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-00000000000a')$$,
  '42501', null, 'customer: cannot add a recipient to someone else''s enquiry'
);

reset role;

-- =============================================================================================
-- CREATOR A (approved, has not answered E1 yet)
-- =============================================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}', true);

select is((select count(*)::int from public.creators), 1, 'creator: reads only their own creator row');
select is((select whatsapp_e164 from public.creators), '+919000000021', 'creator: can read their own private contact details');
select lives_ok($$update public.creators set tagline = 'Hello' where id = 'ca000000-0000-4000-8000-00000000000a'$$, 'creator: can edit their own profile text');
select throws_ok($$update public.creators set status = 'suspended' where id = 'ca000000-0000-4000-8000-00000000000a'$$, '42501', null, 'creator: cannot change their own status');
select throws_ok($$update public.creators set verification_level = 'verified', verified_at = now() where id = 'ca000000-0000-4000-8000-00000000000a'$$, '42501', null, 'creator: cannot make themselves verified');
select throws_ok($$update public.creators set verified_method = 'self' where id = 'ca000000-0000-4000-8000-00000000000a'$$, '42501', null, 'creator: cannot change verified_method');
select throws_ok($$update public.creators set is_demo = true where id = 'ca000000-0000-4000-8000-00000000000a'$$, '42501', null, 'creator: cannot flag themselves as demo');
select throws_ok($$update public.creators set approved_by = '11111111-1111-4111-8111-111111111111' where id = 'ca000000-0000-4000-8000-00000000000a'$$, '42501', null, 'creator: cannot change who approved them');
select is((select count(*)::int from public.creators where id = 'ca000000-0000-4000-8000-00000000000b'), 0, 'creator: cannot read another creator''s row');
select is(
  (select count(*)::int from public.packages),
  2,
  'creator: reads their own packages (active and hidden) and nobody else''s'
);
select throws_ok($$insert into public.packages (creator_id, name) values ('ca000000-0000-4000-8000-00000000000b', 'Not mine')$$, '42501', null, 'creator: cannot add a package to another creator');
select lives_ok($$insert into public.packages (creator_id, name) values ('ca000000-0000-4000-8000-00000000000a', 'Mine')$$, 'creator: can add their own package');
select is((select count(*)::int from public.portfolio_items), 2, 'creator: reads their own items, approved and pending, and not another creator''s');
select lives_ok($$update public.portfolio_items set alt_text = 'Better words' where id = 'b1000000-0000-4000-8000-000000000002'$$, 'creator: can edit alt text of their own item');
select throws_ok($$update public.portfolio_items set moderation_status = 'approved' where id = 'b1000000-0000-4000-8000-000000000002'$$, '42501', null, 'creator: cannot approve their own photo');
select throws_ok($$update public.portfolio_items set variants = '{"x": 1}' where id = 'b1000000-0000-4000-8000-000000000002'$$, '42501', null, 'creator: cannot write the public file list');
select throws_ok($$insert into public.portfolio_items (creator_id, kind, original_path, alt_text, moderation_status) values ('ca000000-0000-4000-8000-00000000000a', 'image', 'x', 'y', 'approved')$$, '42501', null, 'creator: cannot add a photo that is already approved');
select lives_ok($$insert into public.portfolio_items (creator_id, kind, original_path) values ('ca000000-0000-4000-8000-00000000000a', 'image', 'private/a-3.jpg')$$, 'creator: can start an upload');
select throws_ok($$insert into public.portfolio_items (creator_id, kind, original_path) values ('ca000000-0000-4000-8000-00000000000b', 'image', 'x')$$, '42501', null, 'creator: cannot add to another creator''s portfolio');

-- the inbox: event details and first name only, until they accept
select is((select count(*)::int from public.creator_inbox), 2, 'creator: inbox has the enquiries addressed to them (and only those)');
select is((select first_name from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), 'Priya', 'creator: sees the customer''s first name');
select is((select full_name from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), null, 'creator: does not see the full name before accepting');
select is((select phone_e164 from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), null, 'creator: does not see the phone before accepting');
select is((select whatsapp_e164 from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), null, 'creator: does not see the customer''s WhatsApp before accepting');
select is((select email from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), null, 'creator: does not see the customer''s email before accepting');
select is((select sent_to_count from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), 2, 'creator: sees "sent to 2 creators", not who');
select is((select count(*)::int from public.enquiries), 0, 'creator: cannot read the enquiries table');
select is((select count(*)::int from public.enquiry_recipients where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), 1, 'creator: sees only their own recipient row on an enquiry, not the other creators'' rows');
select is((select count(*)::int from public.quotes), 0, 'creator: cannot see another creator''s quote');
select throws_ok(
  $$insert into public.quotes (recipient_id, amount_minor, valid_until) select id, 100, now() + interval '3 days' from public.enquiry_recipients where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$,
  '23514', 'Accept the enquiry before sending a quote', 'creator: cannot quote before accepting'
);
select throws_ok($$update public.enquiry_recipients set contact_unlocked_at = now() where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$, '42501', null, 'creator: cannot unlock contact details by hand');
select throws_ok($$update public.enquiry_recipients set status = 'booked' where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$, '23514', null, 'creator: cannot jump to booked');
select lives_ok($$update public.enquiry_recipients set status = 'accepted' where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$, 'creator: can accept');
select is((select contact_unlocked_at is not null from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), true, 'creator: accepting unlocks the contact details');
select is((select full_name from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), 'Priya Customer One', 'creator: sees the full name after accepting');
select is((select phone_e164 from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), '+919000000011', 'creator: sees the phone after accepting');
select is((select whatsapp_e164 from public.creator_inbox where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), '+919000000011', 'creator: sees the customer''s WhatsApp after accepting');
select throws_ok(
  $$insert into public.quotes (recipient_id, amount_minor, valid_until) select id, 100, now() - interval '1 day' from public.enquiry_recipients where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$,
  '23514', 'A quote must be valid until a time in the future', 'creator: a quote must be valid into the future'
);
select lives_ok(
  $$insert into public.quotes (recipient_id, amount_minor, valid_until) select id, 4500000, now() + interval '5 days' from public.enquiry_recipients where creator_id = 'ca000000-0000-4000-8000-00000000000a' and enquiry_id = 'e1000000-0000-4000-8000-000000000001'$$,
  'creator: can quote after accepting'
);
select is((select status::text from public.enquiry_recipients where enquiry_id = 'e1000000-0000-4000-8000-000000000001'), 'quoted', 'creator: saving a quote moves the enquiry to quoted');
select is((select count(*)::int from public.quotes), 1, 'creator: sees their own quote only');

select is((select count(*)::int from public.verification_requests), 1, 'creator: reads their own verification request');
select is((select count(*)::int from public.verification_checks), 0, 'creator: never reads verification notes');
select throws_ok($$insert into public.verification_requests (creator_id) values ('ca000000-0000-4000-8000-00000000000b')$$, '42501', null, 'creator: cannot request verification for someone else');
select is((select count(*)::int from public.audit_log), 0, 'creator: reads nothing in the audit log');
select is((select count(*)::int from public.user_roles), 2, 'creator: reads only their own roles (customer and creator)');
select throws_ok($$insert into public.user_roles (user_id, role) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'admin')$$, '42501', null, 'creator: cannot make themselves an admin');
select is((select count(*)::int from public.reports), 0, 'creator: cannot read reports');
select lives_ok(
  $$insert into public.enquiries (id, customer_user_id, first_name) values ('e4000000-0000-4000-8000-000000000004', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Me')$$,
  'creator: can also be a customer and make an enquiry'
);
select throws_ok(
  $$insert into public.enquiry_recipients (enquiry_id, creator_id) values ('e4000000-0000-4000-8000-000000000004', 'ca000000-0000-4000-8000-00000000000a')$$,
  '23514', 'You cannot send an enquiry to your own profile', 'creator: cannot send an enquiry to their own profile'
);

reset role;

-- A person with no creator profile yet starts one as a plain draft only
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "99999999-9999-4999-8999-999999999999", "role": "authenticated"}', true);
select throws_ok($$insert into public.creators (user_id, type, business_name, slug, status) values ('99999999-9999-4999-8999-999999999999', 'individual', 'New One', 'new-one', 'approved')$$, '42501', null, 'new creator: cannot start as approved');
select throws_ok($$insert into public.creators (user_id, type, business_name, slug, is_demo) values ('99999999-9999-4999-8999-999999999999', 'individual', 'New One', 'new-one', true)$$, '42501', null, 'new creator: cannot start as demo data');
select throws_ok($$insert into public.creators (user_id, type, business_name, slug, verification_level, verified_at) values ('99999999-9999-4999-8999-999999999999', 'individual', 'New One', 'new-one', 'verified', now())$$, '42501', null, 'new creator: cannot start as verified');
select throws_ok($$insert into public.creators (user_id, type, business_name, slug) values ('11111111-1111-4111-8111-111111111111', 'individual', 'New One', 'new-one')$$, '42501', null, 'new creator: cannot create a profile for someone else');
select lives_ok($$insert into public.creators (user_id, type, business_name, slug) values ('99999999-9999-4999-8999-999999999999', 'individual', 'New One', 'new-one')$$, 'new creator: can start a plain draft');
reset role;
select is(
  (select count(*)::int from public.user_roles where user_id = '99999999-9999-4999-8999-999999999999' and role = 'creator'),
  1,
  'starting a creator profile grants the creator role (by the database, not the browser)'
);

-- =============================================================================================
-- ADMIN
-- =============================================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "ffffffff-ffff-4fff-8fff-ffffffffffff", "role": "authenticated"}', true);

select ok((select count(*) from public.creators where id::text like 'ca000000-%') = 5, 'admin: reads every creator, whatever their status');
select ok((select count(*) from public.enquiries where id::text like 'e%000000-%') >= 2, 'admin: reads every enquiry');
select is((select count(*)::int from public.quotes), 2, 'admin: reads every quote');
select is((select count(*)::int from public.verification_checks), 1, 'admin: reads verification notes');
select is((select count(*)::int from public.reports where id = 'f0000000-0000-4000-8000-000000000001'), 1, 'admin: reads reports');
select is((select count(*)::int from public.portfolio_items where creator_id::text like 'ca000000-%'), 4, 'admin: reads every portfolio item, approved or not');
select lives_ok($$update public.creators set status = 'approved' where id = 'ca000000-0000-4000-8000-0000000000e0'$$, 'admin: can approve a pending creator');
select is((select approved_by from public.creators where id = 'ca000000-0000-4000-8000-0000000000e0'), 'ffffffff-ffff-4fff-8fff-ffffffffffff'::uuid, 'admin: the approval records who approved');
select is((select approved_at is not null from public.creators where id = 'ca000000-0000-4000-8000-0000000000e0'), true, 'admin: the approval records when');
select throws_ok($$update public.creators set status = 'draft' where id = 'ca000000-0000-4000-8000-0000000000e0'$$, '23514', null, 'admin: the status machine blocks approved -> draft');
select lives_ok($$update public.creators set verification_level = 'verified', verified_at = now(), verified_method = 'test' where id = 'ca000000-0000-4000-8000-00000000000b'$$, 'admin: can mark a creator verified');
select ok(
  (select count(*) from public.audit_log where target_type = 'creators' and target_id = 'ca000000-0000-4000-8000-0000000000e0' and actor_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff') >= 1,
  'admin: the approval was written to the audit log with the admin as actor'
);
select is(
  (select count(*)::int from public.audit_log where after::text like '%whatsapp_e164%' or after::text like '%contact_email%' or before::text like '%whatsapp_e164%' or before::text like '%contact_email%'),
  0,
  'admin: private contact columns never appear in the audit log'
);
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', null, 'admin: cannot update the audit log');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'admin: cannot delete from the audit log');
select throws_ok($$insert into public.audit_log (action) values ('forged')$$, '42501', null, 'admin: cannot write the audit log by hand');
select lives_ok($$update public.app_settings set value = '4' where key = 'visibility_threshold'$$, 'admin: can change a setting');
select throws_ok($$update public.app_settings set value = '"local"' where key = 'environment'$$, '42501', null, 'admin: cannot change the environment setting');
select throws_ok($$delete from public.app_settings where key = 'environment'$$, '42501', null, 'admin: cannot delete the environment setting');
select lives_ok($$insert into public.user_roles (user_id, role) values ('99999999-9999-4999-8999-999999999999', 'moderator')$$, 'admin: can grant a role');
select lives_ok($$update public.services set sort = sort where slug = 'bridal-makeup'$$, 'admin: can edit the taxonomy');
select throws_ok('select * from public.rate_limits', '42501', null, 'admin: cannot read rate limits from the web (server only)');
select throws_ok('select * from public.dev_outbox', '42501', null, 'admin: cannot read the dev outbox from the web (server only)');
select throws_ok($$select public.purge_demo_data()$$, '42501', null, 'admin: cannot purge demo data from the web (server only)');
select is((select count(*)::int from public.creator_inbox), 0, 'admin: the creator inbox shows only enquiries addressed to their own creator profile');

reset role;

select * from finish();
rollback;
