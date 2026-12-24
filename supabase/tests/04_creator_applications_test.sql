-- pgTAP: creator applications. An applicant can start and read only their own application, cannot decide it,
-- and staff can. Run with: pnpm db:test
begin;
select plan(8);

select has_table('public', 'creator_applications', 'the applications table exists');
select is(
  (select relrowsecurity from pg_class where oid = 'public.creator_applications'::regclass),
  true,
  'row-level security is on for applications'
);
select is(
  (select count(*)::int from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'public' and table_name = 'creator_applications'),
  0,
  'a visitor has no rights on applications'
);
select is(
  (select count(*)::int from information_schema.role_table_grants
    where grantee = 'authenticated' and table_schema = 'public' and table_name = 'creator_applications'
      and privilege_type = 'DELETE'),
  0,
  'a signed-in person cannot delete an application'
);

-- Two demo people.
insert into auth.users (instance_id, id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
                        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   '910000090001', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Applicant one"}', now(), now(), '', '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   '910000090002', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Applicant two"}', now(), now(), '', '', '', '', '', '', '', '');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.creator_applications (user_id, business_name, contact_name, crafts, contact_phone, payload, rights_declared_at)
    values ('a0000000-0000-4000-8000-000000000001', 'Test Frames', 'Test Person', array['photography'], '+910000090001', '{}', now())$$,
  'an applicant can submit their own application'
);
select throws_ok(
  $$insert into public.creator_applications (user_id, business_name, contact_name, crafts, contact_phone, payload, rights_declared_at)
    values ('a0000000-0000-4000-8000-000000000002', 'Not Mine', 'Someone Else', array['photography'], '+910000090002', '{}', now())$$,
  '42501',
  null,
  'an applicant cannot apply for someone else'
);
select throws_ok(
  $$update public.creator_applications set status = 'approved' where user_id = 'a0000000-0000-4000-8000-000000000001'$$,
  '23514',
  null,
  'an applicant cannot approve their own application'
);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.creator_applications),
  0,
  'another person cannot read it'
);

select finish();
rollback;
