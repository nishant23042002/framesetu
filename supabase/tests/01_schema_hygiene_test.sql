-- pgTAP: the shape of the database and the "closed by default" rule.
--   * every table in "public" has row-level security switched on
--   * visitors (anon) have rights on a short, named list of tables and views, and no others
--   * signed-in people never get delete rights on the audit log, and no rights on server-only tables
--   * the 14 enums, the 25-service taxonomy and the default settings are in place
-- Run with: pnpm db:test   (supabase test db)
begin;
select * from no_plan();

-- 1. Row-level security is on for every table -------------------------------------------------
select is(
  (select count(*)::int from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'every table in public has row-level security switched on'
);

-- 2. What a visitor can touch at all ----------------------------------------------------------
select is(
  (select coalesce(array_agg(table_name::text order by table_name::text), '{}')
     from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'public' and privilege_type = 'SELECT'),
  array[
    'budget_bands', 'category_styles', 'consent_texts', 'enquiry_form_definitions', 'occasions',
    'public_albums', 'public_availability_blocks', 'public_availability_weekly', 'public_categories',
    'public_creator_areas', 'public_creator_categories', 'public_creator_services', 'public_creators',
    'public_locations', 'public_packages', 'public_portfolio_items', 'services', 'styles', 'synonyms'
  ]::text[],
  'a visitor can read only the public views and the public taxonomy tables'
);

select is(
  (select count(*)::int from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'public' and privilege_type <> 'SELECT'),
  0,
  'a visitor has no write rights on anything'
);

-- 3. Server-only tables: no rights for the web roles ------------------------------------------
select is(
  (select count(*)::int from information_schema.role_table_grants
    where grantee in ('anon', 'authenticated') and table_schema = 'public'
      and table_name in ('rate_limits', 'otp_issues', 'jobs', 'daily_counts', 'dev_outbox', 'tracking_tokens')),
  0,
  'rate_limits, otp_issues, jobs, daily_counts, dev_outbox and tracking_tokens are closed to the web roles'
);

select is(
  (select count(*)::int from information_schema.role_table_grants
    where grantee = 'authenticated' and table_schema = 'public' and table_name = 'audit_log'
      and privilege_type <> 'SELECT'),
  0,
  'signed-in people can only read the audit log, never write, update or delete it'
);

-- 4. Functions: the server-only ones are closed to the web roles ------------------------------
select is(
  (select count(*)::int from information_schema.routine_privileges
    where grantee in ('anon', 'authenticated', 'PUBLIC') and routine_schema = 'public'
      and routine_name in ('check_rate_limit', 'clear_rate_limit', 'purge_demo_data', 'app_setting')),
  0,
  'check_rate_limit, clear_rate_limit, purge_demo_data and app_setting cannot be called from the web'
);

-- 5. Taxonomy seed (the real lists) -----------------------------------------------------------
select is((select count(*)::int from public.categories where parent_id is null), 4, '4 top-level categories');
select is((select count(*)::int from public.services), 25, '25 services after the clean-up');
select is((select count(*)::int from public.styles), 14, '14 styles');
select is((select count(*)::int from public.occasions), 15, '15 occasions');
select ok((select count(*) from public.locations) >= 22, 'the Maharashtra location starter seed is in');
select is(
  (select count(*)::int from public.budget_bands where not is_draft),
  0,
  'budget bands are only flagged drafts'
);
select is(
  (select count(*)::int from public.services s where s.slug in ('hair-styling', 'beauty-parlours', 'professional-makeup-artists', 'home-beauty-services')),
  0,
  'the duplicate and the creator-type or delivery-mode entries are not services'
);

-- 6. Default settings (docs/BLUEPRINT-TECHNICAL.md sections 2.1 and 3) -------------------------
select is((select value from public.app_settings where key = 'visibility_threshold'), '3'::jsonb, 'visibility threshold N = 3');
select is((select value from public.app_settings where key = 'max_recipients'), '3'::jsonb, 'at most 3 recipients');
select is((select value from public.app_settings where key = 'otp.length'), '6'::jsonb, 'sign-in codes have 6 digits');
select is((select value from public.app_settings where key = 'otp.valid_minutes'), '5'::jsonb, 'sign-in codes work 5 minutes');
select is((select value from public.app_settings where key = 'otp.max_wrong_tries'), '5'::jsonb, '5 wrong tries');
select is((select value from public.app_settings where key = 'otp.resend_seconds'), '30'::jsonb, 'resend after 30 seconds');
select is((select value from public.app_settings where key = 'otp.max_codes_per_hour'), '5'::jsonb, '5 codes an hour');
select is((select value from public.app_settings where key = 'session.customer_days'), '30'::jsonb, 'customer session 30 days');
select is((select value from public.app_settings where key = 'session.admin_hours'), '12'::jsonb, 'admin session 12 hours');

select * from finish();
rollback;
