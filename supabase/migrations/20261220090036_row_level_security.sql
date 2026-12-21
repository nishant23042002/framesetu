-- FRAMESETU database, part 7 of 8: row-level security and table rights.
-- docs/BLUEPRINT-TECHNICAL.md section 2.2 "Who can see what".
--
-- Principles:
--   * Every table in "public" has row-level security switched on.
--   * Closed by default: the web roles (anon = visitor, authenticated = signed in) get NO rights on a
--     table unless this file grants them, and a row is visible only if a policy says so.
--   * Visitors never read the creators table directly. They read public views (next migration) that
--     leave out phone, email, WhatsApp and status fields.
--   * Creators never read the enquiries table directly. They read the creator_inbox view, which hides
--     the customer's full name, phone, WhatsApp and email until contact_unlocked_at.
--   * The server's service key bypasses row-level security. It is used only for jobs, the sign-in
--     hook, photo processing, reports, tracking links and verification files.
--
-- Admins hold every role at launch. A "staff" check is: admin, or the role named in the policy.

-- ---------------------------------------------------------------------------------------------
-- 0. Start closed
-- ---------------------------------------------------------------------------------------------
-- New tables and functions made later must be opened on purpose.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Row-level security on every table.
alter table public.profiles                  enable row level security;
alter table public.user_roles                enable row level security;
alter table public.app_settings              enable row level security;
alter table public.audit_log                 enable row level security;
alter table public.rate_limits               enable row level security;
alter table public.jobs                      enable row level security;
alter table public.daily_counts              enable row level security;
alter table public.dev_outbox                enable row level security;
alter table public.otp_issues                enable row level security;
alter table public.categories                enable row level security;
alter table public.services                  enable row level security;
alter table public.styles                    enable row level security;
alter table public.category_styles           enable row level security;
alter table public.occasions                 enable row level security;
alter table public.locations                 enable row level security;
alter table public.synonyms                  enable row level security;
alter table public.budget_bands              enable row level security;
alter table public.creators                  enable row level security;
alter table public.creator_categories        enable row level security;
alter table public.creator_services          enable row level security;
alter table public.packages                  enable row level security;
alter table public.creator_areas             enable row level security;
alter table public.availability_weekly       enable row level security;
alter table public.availability_blocks       enable row level security;
alter table public.albums                    enable row level security;
alter table public.portfolio_items           enable row level security;
alter table public.reports                   enable row level security;
alter table public.verification_requests     enable row level security;
alter table public.verification_checks       enable row level security;
alter table public.consent_texts             enable row level security;
alter table public.consent_records           enable row level security;
alter table public.enquiry_form_definitions  enable row level security;
alter table public.enquiries                 enable row level security;
alter table public.enquiry_recipients        enable row level security;
alter table public.quotes                    enable row level security;
alter table public.consent_recipients        enable row level security;
alter table public.tracking_tokens           enable row level security;
alter table public.notifications             enable row level security;

-- ---------------------------------------------------------------------------------------------
-- 1. Functions the policies call (everything else stays closed)
-- ---------------------------------------------------------------------------------------------
grant execute on function public.has_role(public.app_role)   to anon, authenticated;
grant execute on function public.is_admin()                  to anon, authenticated;
grant execute on function public.owns_creator(uuid)          to anon, authenticated;
grant execute on function public.owns_enquiry(uuid)          to anon, authenticated;
grant execute on function public.album_belongs_to_creator(uuid, uuid) to anon, authenticated;
grant execute on function public.is_enquiry_recipient(uuid)  to anon, authenticated;
grant execute on function public.app_env()                   to anon, authenticated;
grant execute on function public.visibility_threshold()      to anon, authenticated;
-- Used as a column default when a signed-in person creates an enquiry.
grant execute on function public.generate_enquiry_reference() to authenticated;
grant execute on function public.is_api_caller()             to anon, authenticated;
-- Signed-in people can call these on purpose (each checks who is asking).
grant execute on function public.submit_creator_for_approval()                       to authenticated;
grant execute on function public.log_admin_action(text, text, text, jsonb, jsonb)    to authenticated;
-- The server only.
grant execute on function public.check_rate_limit(text, integer, interval) to service_role;
grant execute on function public.clear_rate_limit(text)                    to service_role;
grant execute on function public.purge_demo_data()                         to service_role;
grant execute on function public.app_setting(text)                         to service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. People and settings
-- ---------------------------------------------------------------------------------------------
-- profiles: you see and edit your own (name and language only; a trigger enforces that). Admin sees all.
grant select, update on public.profiles to authenticated;
create policy profiles_select_own   on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update_own   on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- user_roles: you can read your own roles. Only an admin can grant or remove roles.
grant select, insert, update, delete on public.user_roles to authenticated;
create policy user_roles_select_own on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy user_roles_admin_insert on public.user_roles for insert to authenticated
  with check (public.is_admin());
create policy user_roles_admin_update on public.user_roles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy user_roles_admin_delete on public.user_roles for delete to authenticated
  using (public.is_admin());

-- app_settings: admin reads and edits (never the "environment" row: a trigger refuses that).
-- Visitors and other roles read nothing here; the server reads settings with its own key.
grant select, insert, update, delete on public.app_settings to authenticated;
create policy app_settings_admin_all on public.app_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- audit_log: admin reads. Nobody inserts from the web (triggers and log_admin_action write it)
-- and nobody can update or delete (also enforced by a trigger).
grant select on public.audit_log to authenticated;
create policy audit_log_admin_select on public.audit_log for select to authenticated
  using (public.is_admin());

-- rate_limits, otp_issues, jobs, daily_counts, dev_outbox: no web access at all (the service key only).
-- Row-level security is on and there is no policy, so the web roles read and write nothing.

-- ---------------------------------------------------------------------------------------------
-- 3. Taxonomy: public to read, admin to change
-- ---------------------------------------------------------------------------------------------
-- categories and locations are read through public_categories and public_locations (they apply the
-- "fewer than N creators stays hidden" rule). Staff read the tables themselves.
grant select, insert, update, delete on public.categories to authenticated;
create policy categories_staff_all on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.locations to authenticated;
create policy locations_staff_all on public.locations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- services, styles, category_styles, occasions, synonyms: anyone reads active rows.
grant select on public.services, public.styles, public.category_styles, public.occasions, public.synonyms to anon;
grant select, insert, update, delete on public.services, public.styles, public.category_styles, public.occasions, public.synonyms to authenticated;

create policy services_read on public.services for select to anon, authenticated
  using (active or public.is_admin());
create policy services_admin_write on public.services for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy styles_read on public.styles for select to anon, authenticated
  using (active or public.is_admin());
create policy styles_admin_write on public.styles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy category_styles_read on public.category_styles for select to anon, authenticated using (true);
create policy category_styles_admin_write on public.category_styles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy occasions_read on public.occasions for select to anon, authenticated
  using (active or public.is_admin());
create policy occasions_admin_write on public.occasions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy synonyms_read on public.synonyms for select to anon, authenticated using (true);
create policy synonyms_admin_write on public.synonyms for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- budget_bands: visitors read confirmed bands. Flagged drafts are hidden in production.
grant select on public.budget_bands to anon;
grant select, insert, update, delete on public.budget_bands to authenticated;
create policy budget_bands_read on public.budget_bands for select to anon, authenticated
  using (not is_draft or public.app_env() <> 'production' or public.is_admin());
create policy budget_bands_admin_write on public.budget_bands for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------------------------
-- 4. Creators and their work
-- ---------------------------------------------------------------------------------------------
-- creators: the owner reads and edits their own row (a trigger stops status, verification_* and
-- is_demo). Admin reads and edits all. Everyone else reads public_creators, not this table.
grant select, insert, update on public.creators to authenticated;
create policy creators_select_own on public.creators for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy creators_insert_own on public.creators for insert to authenticated
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy creators_update_own on public.creators for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- Child tables of a creator: the owner has full access to their own rows, admin to all.
-- Visitors and customers read them through the public_* views.
grant select, insert, update, delete on
  public.creator_categories, public.creator_services, public.packages, public.creator_areas,
  public.availability_weekly, public.availability_blocks, public.albums
  to authenticated;

create policy creator_categories_owner on public.creator_categories for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy creator_services_owner on public.creator_services for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy packages_owner on public.packages for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy creator_areas_owner on public.creator_areas for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy availability_weekly_owner on public.availability_weekly for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy availability_blocks_owner on public.availability_blocks for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy albums_owner on public.albums for all to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());

-- portfolio_items: the owner sees every item of theirs (unapproved ones are theirs only), moderators
-- and admin see all and decide. A trigger limits what a creator may change.
grant select, insert, update, delete on public.portfolio_items to authenticated;
create policy portfolio_items_select on public.portfolio_items for select to authenticated
  using (public.owns_creator(creator_id) or public.is_admin() or public.has_role('moderator'));
create policy portfolio_items_insert_owner on public.portfolio_items for insert to authenticated
  with check (public.owns_creator(creator_id) or public.is_admin());
create policy portfolio_items_update on public.portfolio_items for update to authenticated
  using (public.owns_creator(creator_id) or public.is_admin() or public.has_role('moderator'))
  with check (public.owns_creator(creator_id) or public.is_admin() or public.has_role('moderator'));
create policy portfolio_items_delete_owner on public.portfolio_items for delete to authenticated
  using (public.owns_creator(creator_id) or public.is_admin());

-- reports: written by the server; admin and moderators read and handle them.
grant select, update on public.reports to authenticated;
create policy reports_staff_select on public.reports for select to authenticated
  using (public.is_admin() or public.has_role('moderator'));
create policy reports_staff_update on public.reports for update to authenticated
  using (public.is_admin() or public.has_role('moderator'))
  with check (public.is_admin() or public.has_role('moderator'));

-- ---------------------------------------------------------------------------------------------
-- 5. Verification: verifier and admin only. A creator may see the state of their own request.
-- ---------------------------------------------------------------------------------------------
grant select, insert, update on public.verification_requests to authenticated;
create policy verification_requests_select on public.verification_requests for select to authenticated
  using (public.owns_creator(creator_id) or public.is_admin() or public.has_role('verifier'));
create policy verification_requests_insert_owner on public.verification_requests for insert to authenticated
  with check (
    (public.owns_creator(creator_id) and status = 'requested'
      and exists (select 1 from public.creators c where c.id = creator_id and c.status = 'approved'))
    or public.is_admin() or public.has_role('verifier')
  );
create policy verification_requests_staff_update on public.verification_requests for update to authenticated
  using (public.is_admin() or public.has_role('verifier'))
  with check (public.is_admin() or public.has_role('verifier'));

-- The checks and their private notes are never visible to the creator.
grant select, insert, update, delete on public.verification_checks to authenticated;
create policy verification_checks_staff on public.verification_checks for all to authenticated
  using (public.is_admin() or public.has_role('verifier'))
  with check (public.is_admin() or public.has_role('verifier'));

-- ---------------------------------------------------------------------------------------------
-- 6. Consent and enquiry forms
-- ---------------------------------------------------------------------------------------------
-- The wording shown to people is public.
grant select on public.consent_texts to anon;
grant select, insert, update, delete on public.consent_texts to authenticated;
create policy consent_texts_read on public.consent_texts for select to anon, authenticated using (true);
create policy consent_texts_admin_write on public.consent_texts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- consent_records: own read and insert; admin reads.
grant select, insert on public.consent_records to authenticated;
create policy consent_records_select on public.consent_records for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy consent_records_insert_own on public.consent_records for insert to authenticated
  with check (user_id = (select auth.uid()));

grant select, insert on public.consent_recipients to authenticated;
create policy consent_recipients_select on public.consent_recipients for select to authenticated
  using (
    exists (select 1 from public.consent_records r where r.id = consent_id and r.user_id = (select auth.uid()))
    or public.is_admin()
  );
create policy consent_recipients_insert_own on public.consent_recipients for insert to authenticated
  with check (
    exists (select 1 from public.consent_records r where r.id = consent_id and r.user_id = (select auth.uid()))
  );

-- Enquiry form definitions: the form is shown before sign-in, so visitors read active ones.
grant select on public.enquiry_form_definitions to anon;
grant select, insert, update, delete on public.enquiry_form_definitions to authenticated;
create policy enquiry_form_definitions_read on public.enquiry_form_definitions for select to anon, authenticated
  using (active or public.is_admin());
create policy enquiry_form_definitions_admin_write on public.enquiry_form_definitions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------------------------
-- 7. Enquiries, recipients and quotes
-- ---------------------------------------------------------------------------------------------
-- enquiries: the customer reads their own; admin reads all. A creator does NOT read this table:
-- they read creator_inbox, which hides full name, phone, WhatsApp and email until the creator accepts.
grant select, insert on public.enquiries to authenticated;
create policy enquiries_select on public.enquiries for select to authenticated
  using (customer_user_id = (select auth.uid()) or public.is_admin());
create policy enquiries_insert_own on public.enquiries for insert to authenticated
  with check (customer_user_id = (select auth.uid()));

-- enquiry_recipients: the customer reads where their enquiry went; the creator reads and answers
-- their own rows (status only, by a trigger); the customer adds recipients to their own enquiry.
grant select, insert, update on public.enquiry_recipients to authenticated;
create policy enquiry_recipients_select on public.enquiry_recipients for select to authenticated
  using (
    public.owns_enquiry(enquiry_id) or public.owns_creator(creator_id) or public.is_admin()
  );
create policy enquiry_recipients_insert_customer on public.enquiry_recipients for insert to authenticated
  with check (public.owns_enquiry(enquiry_id));
create policy enquiry_recipients_update_creator on public.enquiry_recipients for update to authenticated
  using (public.owns_creator(creator_id) or public.is_admin())
  with check (public.owns_creator(creator_id) or public.is_admin());

-- quotes: a creator writes and reads their own quotes; the customer reads quotes on their own
-- enquiries; admin reads all. A creator never sees another creator's quote.
grant select, insert on public.quotes to authenticated;
create policy quotes_select on public.quotes for select to authenticated
  using (
    exists (
      select 1 from public.enquiry_recipients r
      where r.id = recipient_id
        and (public.owns_creator(r.creator_id) or public.owns_enquiry(r.enquiry_id))
    )
    or public.is_admin()
  );
create policy quotes_insert_creator on public.quotes for insert to authenticated
  with check (
    exists (
      select 1 from public.enquiry_recipients r
      where r.id = recipient_id and public.owns_creator(r.creator_id)
    )
  );

-- tracking_tokens: the server only (no policy).

-- notifications: people read their own.
grant select, update on public.notifications to authenticated;
create policy notifications_select_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
