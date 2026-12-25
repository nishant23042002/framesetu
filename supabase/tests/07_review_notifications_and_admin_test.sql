-- pgTAP: the review loop, notifications and team actions.
--   * an applicant cannot write the team's notes or checklist; sending again is counted by the database
--   * notifications are written by the database, never by a browser
--   * deleting, free days and voiding are admin only, and there is always one admin
--   * a team-confirmed number stands in for the code while SMS is off; a logo shows only after review
-- Run with: pnpm db:test
begin;
select * from no_plan();

create function pg_temp.mk_user(p_id uuid, p_phone text, p_email text default null, p_verified boolean default true) returns void
language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, phone, phone_confirmed_at, email, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_phone, case when p_verified and p_phone is not null then now() end,
    p_email, case when p_verified and p_email is not null then now() end,
    '{}', '{}', now(), now(), '', '', '', '', '', '', '', ''
  )
$$;

create function pg_temp.as_user(p_id uuid) returns void
language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true)
$$;

select pg_temp.mk_user('77000000-0000-4000-8000-000000000001', '919444444401');                       -- applicant
select pg_temp.mk_user('77000000-0000-4000-8000-000000000002', '919444444402');                       -- admin
select pg_temp.mk_user('77000000-0000-4000-8000-000000000003', null, 'mail-only@test.example');       -- email sign-in
insert into public.user_roles (user_id, role) values ('77000000-0000-4000-8000-000000000002', 'admin');

-- 1. Applications --------------------------------------------------------------------------------
select has_column('public', 'creator_applications', 'section_feedback', 'applications keep the team''s notes per step');
select has_column('public', 'creator_applications', 'verification_checks', 'applications keep the checklist');
select has_column('public', 'creator_applications', 'revision_count', 'applications count how often they were sent');

set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000001');
select throws_ok(
  $$insert into public.creator_applications (user_id, business_name, contact_name, crafts, contact_phone, payload, rights_declared_at, section_feedback)
    values ('77000000-0000-4000-8000-000000000001', 'Salon One', 'A Person', array['salon'], '+919444444401', '{}', now(), '{"you":"x"}')$$,
  '42501', null, 'an applicant cannot write the team''s notes'
);
select lives_ok(
  $$insert into public.creator_applications (id, user_id, business_name, contact_name, crafts, contact_phone, payload, rights_declared_at)
    values ('77a00000-0000-4000-8000-000000000001', '77000000-0000-4000-8000-000000000001', 'Salon One', 'A Person', array['salon', 'makeup'], '+919444444401', '{}', now())$$,
  'salon and beauty parlour is a craft you can apply with'
);
select throws_ok(
  $$update public.creator_applications set verification_checks = '{"contact":{"result":"pass"}}' where id = '77a00000-0000-4000-8000-000000000001'$$,
  '42501', null, 'an applicant cannot tick the team''s checklist'
);
select throws_ok(
  $$update public.creator_applications set revision_count = 9 where id = '77a00000-0000-4000-8000-000000000001'$$,
  '42501', null, 'an applicant cannot change the count'
);
select throws_ok(
  $$select public.admin_delete_application('77a00000-0000-4000-8000-000000000001', 'mine')$$,
  '42501', 'Only an admin can delete an application', 'an applicant cannot delete'
);
select throws_ok(
  $$insert into public.notifications (user_id, channel, template) values ('77000000-0000-4000-8000-000000000001', 'in_app', 'x')$$,
  '42501', null, 'a browser cannot write a notification'
);
select throws_ok(
  $$select public.notify_user('77000000-0000-4000-8000-000000000002', 'x')$$,
  '42501', null, 'a browser cannot send one to somebody else either'
);
select is(
  (select count(*)::int from public.notifications where template = 'application_received'),
  1,
  'the applicant is told the application arrived'
);

reset role;
select is(
  (select count(*)::int from public.notifications where user_id = '77000000-0000-4000-8000-000000000002' and template = 'application_new'),
  1,
  'the admin is told there is a new application'
);

set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select lives_ok(
  $$update public.creator_applications
       set status = 'changes_requested', decision_note = 'Add work links', section_feedback = '{"work":"Add your Instagram"}'
     where id = '77a00000-0000-4000-8000-000000000001'$$,
  'an admin can ask for changes with a note per step'
);
select pg_temp.as_user('77000000-0000-4000-8000-000000000001');
select is(
  (select payload -> 'sections' from public.notifications where template = 'application_changes'),
  '["work"]'::jsonb,
  'the applicant is told which steps to fix'
);
select lives_ok(
  $$update public.creator_applications set status = 'submitted', business_name = 'Salon One Studio' where id = '77a00000-0000-4000-8000-000000000001'$$,
  'the applicant can send it again'
);
select is(
  (select revision_count from public.creator_applications where id = '77a00000-0000-4000-8000-000000000001'),
  2,
  'sending again is counted'
);
reset role;
select is(
  (select count(*)::int from public.notifications where user_id = '77000000-0000-4000-8000-000000000002' and template = 'application_resubmitted'),
  1,
  'the admin is told it came back'
);

-- 2. Deleting an application ----------------------------------------------------------------------
set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select throws_ok(
  $$select public.admin_delete_application('77a00000-0000-4000-8000-000000000001', ' ')$$,
  '23514', 'Give a reason for deleting', 'deleting needs a reason'
);
select lives_ok(
  $$select public.admin_delete_application('77a00000-0000-4000-8000-000000000001', 'duplicate')$$,
  'an admin can delete an application'
);
select is(
  (select count(*)::int from public.audit_log where action = 'application deleted' and target_id = '77a00000-0000-4000-8000-000000000001'),
  1,
  'the deletion is in the audit log with its reason'
);
reset role;

-- 3. A team-confirmed number while SMS is off ------------------------------------------------------
insert into public.creators (id, user_id, type, business_name, slug, rights_declared_at, rights_text_version)
values ('77c00000-0000-4000-8000-000000000003', '77000000-0000-4000-8000-000000000003', 'individual', 'Mail Creator', 'mail-creator-test', now(), 'test');
insert into public.portfolio_items (creator_id, kind, original_path, moderation_status)
select '77c00000-0000-4000-8000-000000000003', 'image', 'x/' || n, 'pending' from generate_series(1, 8) as n;

set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000003');
select lives_ok(
  $$update public.profiles set contact_phone_e164 = '+919444444403' where id = '77000000-0000-4000-8000-000000000003'$$,
  'a person can save the number they typed'
);
select is(
  (select phone_verified_at from public.profiles where id = '77000000-0000-4000-8000-000000000003'),
  null,
  'and it is not marked as verified'
);
select throws_ok(
  $$update public.creators set confirmed_phone_e164 = '+919444444403', phone_confirmed_at = now() where id = '77c00000-0000-4000-8000-000000000003'$$,
  '42501', null, 'a creator cannot confirm their own number'
);
select throws_ok(
  $$update public.creators set logo_reviewed_at = now() where id = '77c00000-0000-4000-8000-000000000003'$$,
  '42501', null, 'a creator cannot pass their own logo'
);
select throws_ok(
  $$select public.submit_creator_for_approval()$$,
  '23514', 'Verify your mobile number and your email first', 'without a confirmed number the page cannot be sent'
);
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select lives_ok(
  $$update public.creators set confirmed_phone_e164 = '+919444444403', phone_confirmed_at = now(), phone_confirmed_by = '77000000-0000-4000-8000-000000000002'
     where id = '77c00000-0000-4000-8000-000000000003'$$,
  'an admin can confirm the number'
);
select pg_temp.as_user('77000000-0000-4000-8000-000000000003');
select is(public.submit_creator_for_approval()::text, 'pending', 'then the page can be sent');
select is(
  (select count(*)::int from public.notifications where template = 'page_submitted'),
  1,
  'the creator is told the page is waiting'
);

-- 4. Logos show only after review ------------------------------------------------------------------
reset role;
update public.creators set status = 'approved', approved_at = now(), logo_path = 'logos/one.webp'
 where id = '77c00000-0000-4000-8000-000000000003';

set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000003');
select throws_ok(
  $$select public.admin_grant_free_days('77c00000-0000-4000-8000-000000000003', 30, 'free please')$$,
  '42501', 'Only an admin can give free days', 'a creator cannot give themselves free days'
);
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select lives_ok(
  $$select public.admin_grant_free_days('77c00000-0000-4000-8000-000000000003', 30, 'launch offer')$$,
  'an admin can give free days'
);
select is(
  (select logo_path from public.public_creators where id = '77c00000-0000-4000-8000-000000000003'),
  null,
  'a logo nobody has looked at is not on the website'
);
select lives_ok(
  $$update public.creators set logo_reviewed_at = now() where id = '77c00000-0000-4000-8000-000000000003'$$,
  'an admin can pass a logo'
);
select is(
  (select logo_path from public.public_creators where id = '77c00000-0000-4000-8000-000000000003'),
  'logos/one.webp',
  'a passed logo is on the website'
);
reset role;
update public.creators set logo_path = 'logos/two.webp' where id = '77c00000-0000-4000-8000-000000000003';
select is(
  (select logo_reviewed_at from public.creators where id = '77c00000-0000-4000-8000-000000000003'),
  null,
  'a new logo has to be looked at again'
);

-- 5. Voiding a payment -----------------------------------------------------------------------------
set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select throws_ok(
  $$select public.admin_delete_creator('77c00000-0000-4000-8000-000000000003', 'cleanup')$$,
  '23514', 'This creator has payments on record. Suspend the page instead', 'a creator with payments is not deleted'
);
select lives_ok(
  $$select public.admin_void_payment((select id from public.subscription_payments where creator_id = '77c00000-0000-4000-8000-000000000003'), 'given by mistake')$$,
  'an admin can void a payment'
);
select is(
  (select count(*)::int from public.public_creators where id = '77c00000-0000-4000-8000-000000000003'),
  0,
  'the unused time is gone, so the page is off the website'
);
select is(
  (select status from public.subscription_payments where creator_id = '77c00000-0000-4000-8000-000000000003'),
  'refunded',
  'the payment stays on record as refunded'
);
reset role;

-- 6. Deleting a creator ----------------------------------------------------------------------------
select pg_temp.mk_user('77000000-0000-4000-8000-000000000004', '919444444404');
insert into public.creators (id, user_id, type, business_name, slug)
values ('77c00000-0000-4000-8000-000000000004', '77000000-0000-4000-8000-000000000004', 'studio', 'Spare Studio', 'spare-studio-test');
set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select lives_ok(
  $$select public.admin_delete_creator('77c00000-0000-4000-8000-000000000004', 'test profile')$$,
  'an admin can delete a creator with no money or enquiries'
);
select is(
  (select count(*)::int from public.user_roles where user_id = '77000000-0000-4000-8000-000000000004' and role = 'creator'),
  0,
  'the creator role goes with the profile'
);

-- 7. There is always one admin --------------------------------------------------------------------
reset role;
delete from public.user_roles where role = 'admin' and user_id <> '77000000-0000-4000-8000-000000000002';
set local role authenticated;
select pg_temp.as_user('77000000-0000-4000-8000-000000000002');
select throws_ok(
  $$delete from public.user_roles where user_id = '77000000-0000-4000-8000-000000000002' and role = 'admin'$$,
  '23514', 'There must always be at least one admin', 'the last admin cannot be removed'
);
reset role;

-- 8. The new functions are closed to visitors ------------------------------------------------------
select is(
  (select count(*)::int from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('notify_user', 'notify_admins', 'admin_delete_application', 'admin_delete_creator',
                        'admin_grant_free_days', 'admin_void_payment', 'ensure_subscription_notice')
      and has_function_privilege('anon', p.oid, 'execute')),
  0,
  'a visitor can call none of them'
);
select is(
  (select count(*)::int from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('notify_user', 'notify_admins')
      and has_function_privilege('authenticated', p.oid, 'execute')),
  0,
  'a signed-in person cannot call the notification writers'
);

-- Reports are written by the server after its spam checks, never straight from a browser.
select ok(not has_table_privilege('anon', 'public.reports', 'insert'), 'a visitor cannot write a report directly');
select ok(not has_table_privilege('authenticated', 'public.reports', 'insert'), 'a signed-in person cannot write a report directly');
select ok(not has_function_privilege('anon', 'public.check_rate_limit(text, integer, interval)', 'execute'), 'a visitor cannot touch the rate limiter');

select finish();
rollback;
