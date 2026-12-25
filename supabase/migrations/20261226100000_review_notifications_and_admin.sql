-- FRAMESETU: the review loop, in-app notifications and what the team console needs.
--
--   1. Applications: the team's note per step of the form, its checklist, and how many times it was sent.
--   2. Salon and beauty parlour as a fourth craft.
--   3. Email sign-in while SMS is off: a contact number that is never treated as verified, and a number the team
--      confirmed by hand (recorded with who and when).
--   4. Business logos are looked at by the team before the website shows them.
--   5. Team-only actions that need more than a row rule: delete, free days, void a payment.
--   6. Notifications, written by the database itself when something happens.
--
-- Every new function is closed to the web roles by name: a per-schema default cannot take away the "everyone may
-- execute" default of a new function.

-- ---------------------------------------------------------------------------------------------
-- 1. Applications
-- ---------------------------------------------------------------------------------------------
alter table public.creator_applications
  add column section_feedback    jsonb not null default '{}'
    check (jsonb_typeof(section_feedback) = 'object' and pg_column_size(section_feedback) < 10000),
  add column verification_checks jsonb not null default '{}'
    check (jsonb_typeof(verification_checks) = 'object' and pg_column_size(verification_checks) < 10000),
  add column revision_count      integer not null default 1 check (revision_count >= 1);

comment on column public.creator_applications.section_feedback is
  'Form step id -> what the team asks to change. The applicant reads it.';
comment on column public.creator_applications.verification_checks is
  'The team''s checklist: results, who and when. The applicant can read their own row, so never put private notes here.';

-- ---------------------------------------------------------------------------------------------
-- 2. A fourth craft
-- ---------------------------------------------------------------------------------------------
alter table public.creator_applications drop constraint creator_applications_crafts_check;
alter table public.creator_applications add constraint creator_applications_crafts_check
  check (cardinality(crafts) between 1 and 4 and crafts <@ array['photography', 'videography', 'makeup', 'salon']);

create or replace function public.guard_creator_application()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.status <> 'submitted'
         or new.decision_note is not null
         or new.reviewed_by is not null
         or new.reviewed_at is not null
         or new.creator_id is not null
         or new.section_feedback <> '{}'::jsonb
         or new.verification_checks <> '{}'::jsonb
         or new.revision_count <> 1 then
        raise exception 'A new application must start as submitted, with no decision' using errcode = '42501';
      end if;
      new.submitted_at := now();
    else
      if new.id is distinct from old.id
         or new.user_id is distinct from old.user_id
         or new.decision_note is distinct from old.decision_note
         or new.reviewed_by is distinct from old.reviewed_by
         or new.reviewed_at is distinct from old.reviewed_at
         or new.creator_id is distinct from old.creator_id
         or new.submitted_at is distinct from old.submitted_at
         or new.section_feedback is distinct from old.section_feedback
         or new.verification_checks is distinct from old.verification_checks
         or new.revision_count is distinct from old.revision_count then
        raise exception 'An applicant cannot change the decision fields' using errcode = '42501';
      end if;
      if new.status is distinct from old.status
         and not (
              (old.status = 'changes_requested' and new.status in ('submitted', 'withdrawn'))
           or (old.status = 'submitted'         and new.status = 'withdrawn')
         ) then
        raise exception 'An applicant cannot move an application from % to %', old.status, new.status using errcode = '23514';
      end if;
      if old.status not in ('submitted', 'changes_requested') then
        raise exception 'A % application can no longer be changed', old.status using errcode = '23514';
      end if;
    end if;
  end if;
  -- Sending it again is counted and dated here, not by the browser.
  if tg_op = 'UPDATE' and old.status = 'changes_requested' and new.status = 'submitted' then
    new.revision_count := old.revision_count + 1;
    new.submitted_at := now();
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Phone numbers when sign-in is by email
-- ---------------------------------------------------------------------------------------------
alter table public.profiles
  add column contact_phone_e164 text check (contact_phone_e164 ~ '^\+[1-9][0-9]{6,14}$');
comment on column public.profiles.contact_phone_e164 is
  'Private. A number the person typed while signing in by email. Not verified: never treat it as proof.';

alter table public.creators
  add column confirmed_phone_e164 text check (confirmed_phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  add column phone_confirmed_at   timestamptz,
  add column phone_confirmed_by   uuid references public.profiles (id) on delete set null,
  add column logo_reviewed_at     timestamptz,
  add constraint creators_phone_confirmation_complete
    check ((phone_confirmed_at is null) = (confirmed_phone_e164 is null));
comment on column public.creators.confirmed_phone_e164 is
  'Private. A number a person in the team checked by hand, used only while SMS sign-in is off.';

create or replace function public.guard_creator_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if new.status <> 'draft'
       or new.status_reason is not null
       or new.verification_level <> 'listed'
       or new.verified_at is not null
       or new.verified_method is not null
       or new.verified_until is not null
       or new.is_demo
       or new.approved_at is not null
       or new.approved_by is not null
       or new.confirmed_phone_e164 is not null
       or new.phone_confirmed_at is not null
       or new.phone_confirmed_by is not null
       or new.logo_reviewed_at is not null then
      raise exception 'A new creator profile must start as a plain draft' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.guard_creator_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.status is distinct from old.status
       or new.status_reason is distinct from old.status_reason
       or new.verification_level is distinct from old.verification_level
       or new.verified_at is distinct from old.verified_at
       or new.verified_method is distinct from old.verified_method
       or new.verified_until is distinct from old.verified_until
       or new.is_demo is distinct from old.is_demo
       or new.approved_at is distinct from old.approved_at
       or new.approved_by is distinct from old.approved_by
       or new.confirmed_phone_e164 is distinct from old.confirmed_phone_e164
       or new.phone_confirmed_at is distinct from old.phone_confirmed_at
       or new.phone_confirmed_by is distinct from old.phone_confirmed_by
       or new.logo_reviewed_at is distinct from old.logo_reviewed_at then
      raise exception 'A creator cannot change status, verification, demo flag or approval fields' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger audit_creators on public.creators;
create trigger audit_creators after insert or update or delete on public.creators
  for each row execute function public.audit_changes('contact_email', 'whatsapp_e164', 'private_details', 'confirmed_phone_e164');

-- The mobile number is proven by a code, or, while SMS sign-in is not switched on, confirmed by a person in the team.
-- The email address is always proven by a code.
create or replace function public.submit_creator_for_approval()
returns public.creator_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_creator public.creators%rowtype;
  v_profile public.profiles%rowtype;
  v_items integer;
  v_min integer := coalesce((public.app_setting('min_portfolio_items') #>> '{}')::integer, 8);
begin
  if v_uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into v_creator from public.creators where user_id = v_uid for update;
  if not found then
    raise exception 'No creator profile to submit' using errcode = 'P0002';
  end if;
  if v_creator.status not in ('draft', 'rejected') then
    raise exception 'A % profile cannot be submitted', v_creator.status using errcode = '23514';
  end if;
  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.email_verified_at is null
     or (v_profile.phone_verified_at is null and v_creator.phone_confirmed_at is null) then
    raise exception 'Verify your mobile number and your email first' using errcode = '23514';
  end if;
  if v_creator.rights_declared_at is null then
    raise exception 'Accept the rights declaration first' using errcode = '23514';
  end if;
  select count(*) into v_items from public.portfolio_items
   where creator_id = v_creator.id and moderation_status in ('processing', 'pending', 'approved');
  if v_items < v_min then
    raise exception 'Add at least % portfolio items (you have %)', v_min, v_items using errcode = '23514';
  end if;

  update public.creators set status = 'pending', status_reason = null where id = v_creator.id;
  return 'pending';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Logos are reviewed before the website shows them
-- ---------------------------------------------------------------------------------------------
create function public.reset_logo_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.logo_path is distinct from old.logo_path then
    new.logo_reviewed_at := null;
  end if;
  return new;
end;
$$;
revoke all on function public.reset_logo_review() from public, anon, authenticated;
-- Runs after creators_guard_update (triggers run in name order), so the guard sees only what the caller changed.
create trigger creators_logo_review before update of logo_path on public.creators
  for each row execute function public.reset_logo_review();

create or replace view public.public_creators with (security_barrier = true) as
select
  c.id,
  c.slug,
  c.type,
  c.business_name,
  c.tagline,
  c.about,
  c.lang,
  c.verification_level,
  c.verified_at,
  c.experience_years,
  c.languages,
  (c.whatsapp_consent_at is not null) as accepts_whatsapp,
  c.is_demo,
  c.approved_at,
  c.public_details,
  case when c.is_demo or c.logo_reviewed_at is not null then c.logo_path end as logo_path
from public.creators c
where c.status = 'approved'
  and (not c.is_demo or public.app_env() <> 'production')
  and (c.is_demo or public.has_active_subscription(c.id));

-- ---------------------------------------------------------------------------------------------
-- 5. Team actions
-- ---------------------------------------------------------------------------------------------

-- There is always at least one admin.
create function public.guard_admin_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and old.role = 'admin'
     and (tg_op = 'DELETE' or new.role <> 'admin' or new.user_id <> old.user_id)
     and not exists (select 1 from public.user_roles where role = 'admin' and user_id <> old.user_id) then
    raise exception 'There must always be at least one admin' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_admin_role() from public, anon, authenticated;
create trigger user_roles_keep_an_admin before update or delete on public.user_roles
  for each row execute function public.guard_admin_role();

create function public.admin_delete_application(p_application uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app public.creator_applications%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can delete an application' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a reason for deleting' using errcode = '23514';
  end if;
  delete from public.creator_applications where id = p_application returning * into v_app;
  if not found then
    raise exception 'That application was not found' using errcode = 'P0002';
  end if;
  insert into public.audit_log (actor_id, action, target_type, target_id, before, after)
  values ((select auth.uid()), 'application deleted', 'creator_applications', p_application::text,
          jsonb_build_object('business_name', v_app.business_name, 'status', v_app.status),
          jsonb_build_object('reason', btrim(p_reason)));
end;
$$;
revoke all on function public.admin_delete_application(uuid, text) from public, anon;
grant execute on function public.admin_delete_application(uuid, text) to authenticated;

-- Removes a creator profile and everything under it. The person keeps their account and can apply again.
-- Payment records and enquiry history must survive, so a creator with either can only be suspended.
create function public.admin_delete_creator(p_creator uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator public.creators%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can delete a creator' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a reason for deleting' using errcode = '23514';
  end if;
  select * into v_creator from public.creators where id = p_creator for update;
  if not found then
    raise exception 'That creator was not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.subscription_payments where creator_id = p_creator and status in ('paid', 'refunded')) then
    raise exception 'This creator has payments on record. Suspend the page instead' using errcode = '23514';
  end if;
  if exists (select 1 from public.enquiry_recipients where creator_id = p_creator) then
    raise exception 'This creator has enquiries on record. Suspend the page instead' using errcode = '23514';
  end if;

  update public.creator_applications
     set status = 'withdrawn'
   where user_id = v_creator.user_id and status in ('approved', 'submitted', 'changes_requested');
  delete from public.creators where id = p_creator;
  delete from public.user_roles where user_id = v_creator.user_id and role = 'creator';

  insert into public.audit_log (actor_id, action, target_type, target_id, before, after)
  values ((select auth.uid()), 'creator deleted', 'creators', p_creator::text,
          jsonb_build_object('business_name', v_creator.business_name, 'slug', v_creator.slug, 'status', v_creator.status),
          jsonb_build_object('reason', btrim(p_reason)));
end;
$$;
revoke all on function public.admin_delete_creator(uuid, text) from public, anon;
grant execute on function public.admin_delete_creator(uuid, text) to authenticated;

-- Free days given by the team: a zero-rupee payment row, so the history stays in one place.
alter table public.subscription_payments drop constraint subscription_payments_provider_check;
alter table public.subscription_payments add constraint subscription_payments_provider_check
  check (provider in ('razorpay', 'test', 'manual', 'complimentary'));
alter table public.subscription_payments drop constraint subscription_payments_amount_minor_check;
alter table public.subscription_payments add constraint subscription_payments_amount_minor_check
  check (amount_minor > 0 or (provider = 'complimentary' and amount_minor = 0));

create function public.admin_grant_free_days(p_creator uuid, p_days integer, p_note text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from timestamptz;
  v_until timestamptz;
  v_payment uuid;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can give free days' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 366 then
    raise exception 'Choose between 1 and 366 days' using errcode = '23514';
  end if;
  if length(btrim(coalesce(p_note, ''))) < 3 then
    raise exception 'Say why these days are free' using errcode = '23514';
  end if;
  perform 1 from public.creators where id = p_creator for update;
  if not found then
    raise exception 'That creator was not found' using errcode = 'P0002';
  end if;

  select greatest(now(), coalesce(max(s.ends_at), now())) into v_from
  from public.creator_subscriptions s where s.creator_id = p_creator;
  v_until := v_from + make_interval(days => p_days);

  insert into public.subscription_payments (creator_id, amount_minor, months, provider, status, paid_at, receipt_no, note)
  values (p_creator, 0, 1, 'complimentary', 'paid', now(),
          'FS-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('public.subscription_receipt_seq')::text, 6, '0'),
          left(btrim(p_note), 500))
  returning id into v_payment;
  insert into public.creator_subscriptions (creator_id, payment_id, starts_at, ends_at)
  values (p_creator, v_payment, v_from, v_until);

  insert into public.audit_log (actor_id, action, target_type, target_id, after)
  values ((select auth.uid()), 'free days given', 'creators', p_creator::text,
          jsonb_build_object('days', p_days, 'until', v_until, 'reason', btrim(p_note)));
  return v_until;
end;
$$;
revoke all on function public.admin_grant_free_days(uuid, integer, text) from public, anon;
grant execute on function public.admin_grant_free_days(uuid, integer, text) to authenticated;

-- Marks a payment as given back and takes away the unused time it bought. Later periods move up, so no gap opens.
-- This records it only: the money itself is returned at the payment provider or by hand.
create function public.admin_void_payment(p_payment uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.subscription_payments%rowtype;
  v_sub public.creator_subscriptions%rowtype;
  v_removed interval;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can void a payment' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_note, ''))) < 3 then
    raise exception 'Say why this payment is voided' using errcode = '23514';
  end if;
  select * into v_pay from public.subscription_payments where id = p_payment for update;
  if not found then
    raise exception 'That payment was not found' using errcode = 'P0002';
  end if;
  if v_pay.status <> 'paid' then
    raise exception 'Only a paid payment can be voided' using errcode = '23514';
  end if;

  select * into v_sub from public.creator_subscriptions where payment_id = p_payment;
  if found and v_sub.ends_at > greatest(v_sub.starts_at, now()) then
    v_removed := v_sub.ends_at - greatest(v_sub.starts_at, now());
    if v_sub.starts_at >= now() then
      delete from public.creator_subscriptions where id = v_sub.id;
    else
      update public.creator_subscriptions set ends_at = now() where id = v_sub.id;
    end if;
    update public.creator_subscriptions
       set starts_at = starts_at - v_removed, ends_at = ends_at - v_removed
     where creator_id = v_sub.creator_id and id <> v_sub.id and starts_at >= v_sub.ends_at;
  end if;

  update public.subscription_payments
     set status = 'refunded', note = left(concat_ws(' | ', note, 'Voided: ' || btrim(p_note)), 500)
   where id = p_payment;

  insert into public.audit_log (actor_id, action, target_type, target_id, before, after)
  values ((select auth.uid()), 'payment voided', 'subscription_payments', p_payment::text,
          jsonb_build_object('receipt_no', v_pay.receipt_no, 'amount_minor', v_pay.amount_minor),
          jsonb_build_object('reason', btrim(p_note)));
end;
$$;
revoke all on function public.admin_void_payment(uuid, text) from public, anon;
grant execute on function public.admin_void_payment(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 6. Notifications. Written here (and by the server's own key), never from a browser.
-- ---------------------------------------------------------------------------------------------
create index notifications_unread_idx on public.notifications (user_id) where status <> 'read';

create function public.notify_user(p_user uuid, p_template text, p_payload jsonb default '{}')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, channel, template, payload, status, sent_at)
  select p_user, 'in_app', p_template, coalesce(p_payload, '{}'::jsonb), 'sent', now()
  where p_user is not null;
$$;
revoke all on function public.notify_user(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.notify_user(uuid, text, jsonb) to service_role;

create function public.notify_admins(p_template text, p_payload jsonb default '{}')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, channel, template, payload, status, sent_at)
  select r.user_id, 'in_app', p_template, coalesce(p_payload, '{}'::jsonb), 'sent', now()
  from public.user_roles r
  where r.role = 'admin';
$$;
revoke all on function public.notify_admins(text, jsonb) from public, anon, authenticated;
grant execute on function public.notify_admins(text, jsonb) to service_role;

create function public.notify_application_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb := jsonb_build_object('applicationId', new.id, 'businessName', new.business_name);
begin
  if tg_op = 'INSERT' then
    perform public.notify_user(new.user_id, 'application_received', v_payload);
    perform public.notify_admins('application_new', v_payload);
  elsif new.status is distinct from old.status then
    if new.status = 'submitted' then
      perform public.notify_user(new.user_id, 'application_received', v_payload);
      perform public.notify_admins('application_resubmitted', v_payload || jsonb_build_object('revision', new.revision_count));
    elsif new.status = 'changes_requested' then
      perform public.notify_user(new.user_id, 'application_changes',
        v_payload || jsonb_build_object('note', new.decision_note,
          'sections', (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(new.section_feedback) as k)));
    elsif new.status = 'approved' then
      perform public.notify_user(new.user_id, 'application_approved', v_payload);
    elsif new.status = 'declined' then
      perform public.notify_user(new.user_id, 'application_declined', v_payload || jsonb_build_object('note', new.decision_note));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.notify_application_change() from public, anon, authenticated;
create trigger creator_applications_notify after insert or update of status on public.creator_applications
  for each row execute function public.notify_application_change();

create function public.notify_page_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb := jsonb_build_object('creatorId', new.id, 'businessName', new.business_name, 'slug', new.slug);
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'pending' then
    perform public.notify_user(new.user_id, 'page_submitted', v_payload);
    perform public.notify_admins('page_waiting', v_payload);
  elsif new.status = 'approved' then
    perform public.notify_user(new.user_id, case when old.status = 'suspended' then 'page_reinstated' else 'page_approved' end, v_payload);
  elsif new.status = 'rejected' then
    perform public.notify_user(new.user_id, 'page_sent_back', v_payload || jsonb_build_object('note', new.status_reason));
  elsif new.status = 'suspended' then
    perform public.notify_user(new.user_id, 'page_suspended', v_payload || jsonb_build_object('note', new.status_reason));
  end if;
  return new;
end;
$$;
revoke all on function public.notify_page_change() from public, anon, authenticated;
create trigger creators_notify after update of status on public.creators
  for each row execute function public.notify_page_change();

-- One line for a batch: photos decided close together add to the same unread notice.
create function public.notify_photo_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_template text;
  v_id uuid;
begin
  if new.moderation_status is not distinct from old.moderation_status
     or new.moderation_status not in ('approved', 'rejected', 'removed') then
    return new;
  end if;
  select user_id into v_user from public.creators where id = new.creator_id;
  v_template := case when new.moderation_status = 'approved' then 'photo_approved' else 'photo_rejected' end;

  select id into v_id from public.notifications
   where user_id = v_user and template = v_template and status <> 'read' and created_at > now() - interval '6 hours'
   order by created_at desc limit 1;

  if v_id is null then
    perform public.notify_user(v_user, v_template, jsonb_build_object('count', 1, 'note', new.reject_reason));
  else
    update public.notifications
       set payload = payload || jsonb_build_object('count', coalesce((payload ->> 'count')::integer, 1) + 1, 'note', new.reject_reason),
           created_at = now(), sent_at = now()
     where id = v_id;
  end if;
  return new;
end;
$$;
revoke all on function public.notify_photo_change() from public, anon, authenticated;
create trigger portfolio_items_notify after update of moderation_status on public.portfolio_items
  for each row execute function public.notify_photo_change();

create function public.notify_subscription_start()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify_user(c.user_id, 'subscription_active', jsonb_build_object('creatorId', c.id, 'until', new.ends_at))
  from public.creators c where c.id = new.creator_id;
  return new;
end;
$$;
revoke all on function public.notify_subscription_start() from public, anon, authenticated;
create trigger creator_subscriptions_notify after insert on public.creator_subscriptions
  for each row execute function public.notify_subscription_start();

-- There is no job that runs on a clock yet, so "ending soon" is written when the creator next looks. It only
-- ever writes about the caller's own subscription, and once for each end date.
create function public.ensure_subscription_notice()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_until timestamptz;
  v_template text;
begin
  if v_uid is null then
    return;
  end if;
  select max(s.ends_at) into v_until
    from public.creator_subscriptions s
    join public.creators c on c.id = s.creator_id
   where c.user_id = v_uid;
  if v_until is null or v_until > now() + interval '5 days' or v_until < now() - interval '14 days' then
    return;
  end if;
  v_template := case when v_until > now() then 'subscription_expiring' else 'subscription_ended' end;
  if not exists (
    select 1 from public.notifications
     where user_id = v_uid and template = v_template and (payload ->> 'until')::timestamptz = v_until
  ) then
    perform public.notify_user(v_uid, v_template, jsonb_build_object('until', v_until));
  end if;
end;
$$;
revoke all on function public.ensure_subscription_notice() from public, anon;
grant execute on function public.ensure_subscription_notice() to authenticated;
