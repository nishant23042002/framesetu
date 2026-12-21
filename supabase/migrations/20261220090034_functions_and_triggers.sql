-- FRAMESETU database, part 6 of 8: functions and triggers.
-- docs/BLUEPRINT-TECHNICAL.md sections 1.3, 2.2, 3.1 and 3.2.
--
-- What is in here:
--   1. access helpers (has_role, is_admin, owns_creator, app_env, app_setting)
--   2. rate limiting (check_rate_limit, clear_rate_limit)
--   3. profile created on sign-up, and kept in step with the sign-in account
--   4. guards: creators cannot change status, verification_* or is_demo; demo data refused in
--      production; audit_log append-only; at most 3 recipients per enquiry; enquiry contact unlock
--   5. audit triggers
--   6. creator submit-for-approval, and the demo-data purge
--
-- Guard triggers are not "security definer", so they can tell who is calling: public.is_api_caller()
-- is true for a visitor or a signed-in person and false for the server's service key and for our own
-- security-definer functions.

-- =============================================================================================
-- 1. Access helpers
-- =============================================================================================
create function public.app_setting(p_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select value from public.app_settings where key = p_key
$$;

-- The visibility threshold N (default 3), as a number. Public views call it, and a function used inside a
-- view runs with the rights of the person reading the view, so this is its own small function: it
-- returns this one number and does not open the settings table.
create function public.visibility_threshold()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value #>> '{}')::integer from public.app_settings where key = 'visibility_threshold'), 3)
$$;

create function public.app_env()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  -- No setting means production: the safe side.
  select coalesce((select value #>> '{}' from public.app_settings where key = 'environment'), 'production')
$$;

create function public.has_role(p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = p_role
  )
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('admin')
$$;

-- Is the signed-in person the owner of this creator profile?
create function public.owns_creator(p_creator_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.creators
    where id = p_creator_id and user_id = (select auth.uid())
  )
$$;

-- Is this enquiry the signed-in person's own?
create function public.owns_enquiry(p_enquiry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.enquiries
    where id = p_enquiry_id and customer_user_id = (select auth.uid())
  )
$$;

-- Does this album belong to this creator? (Used by the portfolio guard; moderators cannot read albums.)
create function public.album_belongs_to_creator(p_album_id uuid, p_creator_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.albums where id = p_album_id and creator_id = p_creator_id)
$$;

-- Was this enquiry addressed to a creator the signed-in person owns?
create function public.is_enquiry_recipient(p_enquiry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enquiry_recipients r
    join public.creators c on c.id = r.creator_id
    where r.enquiry_id = p_enquiry_id and c.user_id = (select auth.uid())
  )
$$;

-- =============================================================================================
-- 2. Rate limiting. Used by the server (service key) only: the public roles cannot call these.
-- =============================================================================================
-- Counts one more use of a bucket (for example "otp:send:+919000000001") inside a fixed window and
-- says whether it is still within the limit. Refused attempts are counted too, so a flood stays blocked.
create function public.check_rate_limit(p_bucket text, p_max integer, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  if p_bucket is null or length(p_bucket) = 0 or p_max < 1 or p_window <= interval '0' then
    raise exception 'check_rate_limit: bad arguments' using errcode = '22023';
  end if;

  v_window_start := date_bin(p_window, now(), timestamptz '2000-01-01 00:00:00+00');

  insert into public.rate_limits as r (bucket, window_start, count)
  values (p_bucket, v_window_start, 1)
  on conflict (bucket, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  -- Tidy up old windows now and then (about one call in a hundred).
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_count <= p_max;
end;
$$;

-- Starts a bucket over, for example when a fresh sign-in code is sent ("5 wrong tries, then a new code").
create function public.clear_rate_limit(p_bucket text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.rate_limits where bucket = p_bucket
$$;

-- =============================================================================================
-- 3. Profile created on sign-up, and kept in step with the sign-in account
-- =============================================================================================
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone_e164, phone_verified_at, email, email_verified_at)
  values (
    new.id,
    case when coalesce(new.phone, '') = '' then null else '+' || regexp_replace(new.phone, '^\+', '') end,
    new.phone_confirmed_at,
    nullif(lower(coalesce(new.email, '')), ''),
    new.email_confirmed_at
  );
  -- Everyone is a customer. Other roles are granted, never self-assigned.
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  return new;
end;
$$;

create function public.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set phone_e164 = case when coalesce(new.phone, '') = '' then null else '+' || regexp_replace(new.phone, '^\+', '') end,
      phone_verified_at = new.phone_confirmed_at,
      email = nullif(lower(coalesce(new.email, '')), ''),
      email_verified_at = new.email_confirmed_at
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger on_auth_user_updated
  after update of phone, phone_confirmed_at, email, email_confirmed_at on auth.users
  for each row execute function public.handle_user_updated();

-- People can edit their own name and language. Phone, email, verification times and the demo flag
-- come from the sign-in account and cannot be changed from the browser.
create function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if new.id is distinct from old.id
       or new.phone_e164 is distinct from old.phone_e164
       or new.phone_verified_at is distinct from old.phone_verified_at
       or new.email is distinct from old.email
       or new.email_verified_at is distinct from old.email_verified_at
       or new.is_demo is distinct from old.is_demo then
      raise exception 'Only the name and language of a profile can be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger profiles_guard_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- =============================================================================================
-- 4. Guards
-- =============================================================================================

-- ---- Demo data is refused when the environment is production --------------------------------
create function public.refuse_demo_in_production()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_demo and public.app_env() = 'production' then
    raise exception 'Demo data is not allowed when the environment is production' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger creators_refuse_demo before insert or update of is_demo on public.creators
  for each row execute function public.refuse_demo_in_production();
create trigger profiles_refuse_demo before insert or update of is_demo on public.profiles
  for each row execute function public.refuse_demo_in_production();

-- Sign-in codes are only ever written to the dev outbox outside production.
create function public.refuse_outbox_in_production()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.app_env() = 'production' then
    raise exception 'The developer outbox is not available in production' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger dev_outbox_refuse_production before insert on public.dev_outbox
  for each row execute function public.refuse_outbox_in_production();

-- ---- audit_log is append only -------------------------------------------------------------
create function public.audit_log_block_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end;
$$;
create trigger audit_log_no_update_delete before update or delete on public.audit_log
  for each row execute function public.audit_log_block_changes();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.audit_log_block_changes();

-- ---- The "environment" setting can only be changed by the database owner ----------------------
create function public.guard_app_settings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if public.is_api_caller() and old.key = 'environment' then
      raise exception 'The environment setting cannot be changed from the app' using errcode = '42501';
    end if;
    return old;
  end if;
  if public.is_api_caller() and (new.key = 'environment' or (tg_op = 'UPDATE' and old.key = 'environment')) then
    raise exception 'The environment setting cannot be changed from the app' using errcode = '42501';
  end if;
  if public.is_api_caller() then
    new.updated_by := (select auth.uid());
  end if;
  return new;
end;
$$;
create trigger app_settings_guard before insert or update or delete on public.app_settings
  for each row execute function public.guard_app_settings();

-- ---- Creators ---------------------------------------------------------------------------
-- A creator may start a profile only as a plain draft: no status, verification, demo flag or approval.
create function public.guard_creator_insert()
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
       or new.approved_by is not null then
      raise exception 'A new creator profile must start as a plain draft' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger creators_guard_insert before insert on public.creators
  for each row execute function public.guard_creator_insert();

-- Creators can edit their own profile text but never status, verification_*, is_demo or approval.
create function public.guard_creator_update()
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
       or new.approved_by is distinct from old.approved_by then
      raise exception 'A creator cannot change status, verification, demo flag or approval fields' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger creators_guard_update before update on public.creators
  for each row execute function public.guard_creator_update();

-- The status machine of docs/BLUEPRINT-TECHNICAL.md section 3.1, for everyone who is not the server:
--   draft -> pending -> approved <-> suspended ; pending -> rejected -> pending
create function public.creators_status_machine()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if public.is_api_caller() and not (
         (old.status = 'draft'     and new.status = 'pending')
      or (old.status = 'pending'   and new.status in ('approved', 'rejected'))
      or (old.status = 'approved'  and new.status = 'suspended')
      or (old.status = 'suspended' and new.status = 'approved')
      or (old.status = 'rejected'  and new.status = 'pending')
    ) then
      raise exception 'A creator cannot move from % to %', old.status, new.status using errcode = '23514';
    end if;

    if new.status = 'approved' then
      new.approved_at := coalesce(new.approved_at, now());
      if public.is_api_caller() then
        new.approved_by := (select auth.uid());
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger creators_status_machine_trg before update of status on public.creators
  for each row execute function public.creators_status_machine();

-- Whoever starts a creator profile is also a creator (a role of its own, granted here, never by the browser).
create function public.grant_creator_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role) values (new.user_id, 'creator') on conflict do nothing;
  return new;
end;
$$;
create trigger creators_grant_role after insert on public.creators
  for each row execute function public.grant_creator_role();

-- The only way a creator moves from draft to pending (section 3.1). Checks the entry rules.
create function public.submit_creator_for_approval()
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
  if v_profile.phone_verified_at is null or v_profile.email_verified_at is null then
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

-- ---- Portfolio items ---------------------------------------------------------------------
create function public.guard_portfolio_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- An album must belong to the same creator as the item.
  if new.album_id is not null and not public.album_belongs_to_creator(new.album_id, new.creator_id) then
    raise exception 'The album belongs to another creator' using errcode = '23514';
  end if;

  if public.is_api_caller() and not (public.is_admin() or public.has_role('moderator')) then
    if tg_op = 'INSERT' then
      if new.moderation_status <> 'uploading'
         or new.variants <> '{}'::jsonb
         or new.reject_reason is not null
         or new.content_hash is not null then
        raise exception 'A new portfolio item must start as an upload' using errcode = '42501';
      end if;
    else
      -- Creators may edit alt text, style, occasion, place, service, focal point, album and order.
      -- Files, sizes, video links and moderation are the server's and the moderators'.
      if new.id is distinct from old.id
         or new.creator_id is distinct from old.creator_id
         or new.kind is distinct from old.kind
         or new.original_path is distinct from old.original_path
         or new.variants is distinct from old.variants
         or new.width is distinct from old.width
         or new.height is distinct from old.height
         or new.blur_data_url is distinct from old.blur_data_url
         or new.before_path is distinct from old.before_path
         or new.after_path is distinct from old.after_path
         or new.video_provider is distinct from old.video_provider
         or new.video_id is distinct from old.video_id
         or new.video_url is distinct from old.video_url
         or new.moderation_status is distinct from old.moderation_status
         or new.reject_reason is distinct from old.reject_reason
         or new.content_hash is distinct from old.content_hash then
        raise exception 'A creator cannot change files or moderation fields' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger portfolio_items_guard before insert or update on public.portfolio_items
  for each row execute function public.guard_portfolio_item();

-- ---- Enquiries ---------------------------------------------------------------------------
-- The phone on an enquiry is always the sender's verified account phone, never what the browser sent.
create function public.guard_enquiry_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id = new.customer_user_id;
  new.phone_e164 := v_profile.phone_e164;
  new.phone_verified := v_profile.phone_verified_at is not null;
  if public.is_api_caller() and new.status <> 'open' then
    raise exception 'A new enquiry starts open' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger enquiries_guard_insert before insert on public.enquiries
  for each row execute function public.guard_enquiry_insert();

-- At most 3 recipients, only approved creators, never your own profile, and the timers are set here.
create function public.guard_recipient_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enquiry public.enquiries%rowtype;
  v_creator public.creators%rowtype;
  v_max integer := coalesce((public.app_setting('max_recipients') #>> '{}')::integer, 3);
  v_expiry integer := coalesce((public.app_setting('expiry_hours') #>> '{}')::integer, 72);
  v_reminders jsonb := coalesce(public.app_setting('reminder_hours'), '[12, 24]'::jsonb);
begin
  -- Lock the enquiry so two inserts at once cannot both slip under the limit.
  select * into v_enquiry from public.enquiries where id = new.enquiry_id for update;
  if not found then
    raise exception 'Unknown enquiry' using errcode = '23503';
  end if;
  if v_enquiry.status <> 'open' then
    raise exception 'This enquiry is no longer open' using errcode = '23514';
  end if;
  if (select count(*) from public.enquiry_recipients where enquiry_id = new.enquiry_id) >= v_max then
    raise exception 'An enquiry can go to at most % creators', v_max using errcode = '23514';
  end if;

  select * into v_creator from public.creators where id = new.creator_id;
  if not found or v_creator.status <> 'approved' then
    raise exception 'That creator is not available' using errcode = '23514';
  end if;
  if v_creator.user_id = v_enquiry.customer_user_id then
    raise exception 'You cannot send an enquiry to your own profile' using errcode = '23514';
  end if;

  new.status := 'sent';
  new.sent_at := now();
  new.viewed_at := null;
  new.responded_at := null;
  new.contact_unlocked_at := null;
  new.expires_at := now() + make_interval(hours => v_expiry);
  new.remind_12h_at := now() + make_interval(hours => coalesce((v_reminders ->> 0)::integer, 12));
  new.remind_24h_at := now() + make_interval(hours => coalesce((v_reminders ->> 1)::integer, 24));
  return new;
end;
$$;
create trigger enquiry_recipients_guard_insert before insert on public.enquiry_recipients
  for each row execute function public.guard_recipient_insert();

-- Creators answer an enquiry by changing the status, nothing else. Accepting unlocks the contact details.
--   sent -> viewed ; sent|viewed -> accepted|declined ; accepted -> closed ;
--   quoted -> booked|closed ; booked -> closed   (accepted -> quoted happens when a quote is saved)
create function public.guard_recipient_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if new.id is distinct from old.id
       or new.enquiry_id is distinct from old.enquiry_id
       or new.creator_id is distinct from old.creator_id
       or new.sent_at is distinct from old.sent_at
       or new.remind_12h_at is distinct from old.remind_12h_at
       or new.remind_24h_at is distinct from old.remind_24h_at
       or new.expires_at is distinct from old.expires_at
       or new.contact_unlocked_at is distinct from old.contact_unlocked_at then
      raise exception 'Only the status of an enquiry can be changed' using errcode = '42501';
    end if;
  end if;

  if new.status is distinct from old.status then
    if public.is_api_caller() and not (
         (old.status = 'sent'              and new.status in ('viewed', 'accepted', 'declined'))
      or (old.status = 'viewed'            and new.status in ('accepted', 'declined'))
      or (old.status = 'accepted'          and new.status = 'closed')
      or (old.status = 'quoted'            and new.status in ('booked', 'closed'))
      or (old.status = 'booked'            and new.status = 'closed')
    ) then
      raise exception 'An enquiry cannot move from % to %', old.status, new.status using errcode = '23514';
    end if;

    if new.status = 'viewed' then
      new.viewed_at := coalesce(new.viewed_at, now());
    elsif new.status in ('accepted', 'declined') then
      new.viewed_at := coalesce(new.viewed_at, now());
      new.responded_at := coalesce(new.responded_at, now());
    end if;
    -- Accepting is what unlocks the customer's full name, phone and WhatsApp.
    if new.status = 'accepted' then
      new.contact_unlocked_at := coalesce(new.contact_unlocked_at, now());
    end if;
  end if;
  return new;
end;
$$;
create trigger enquiry_recipients_guard_update before update on public.enquiry_recipients
  for each row execute function public.guard_recipient_update();

-- A quote can be sent only after accepting, and it must stay valid for some time.
create function public.guard_quote_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_status public.recipient_status;
begin
  select status into v_status from public.enquiry_recipients where id = new.recipient_id for update;
  if v_status is null or v_status not in ('accepted', 'quoted') then
    raise exception 'Accept the enquiry before sending a quote' using errcode = '23514';
  end if;
  if new.valid_until <= now() then
    raise exception 'A quote must be valid until a time in the future' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger quotes_guard_insert before insert on public.quotes
  for each row execute function public.guard_quote_insert();

create function public.mark_recipient_quoted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.enquiry_recipients
  set status = 'quoted', responded_at = coalesce(responded_at, now())
  where id = new.recipient_id and status = 'accepted';
  return new;
end;
$$;
create trigger quotes_mark_quoted after insert on public.quotes
  for each row execute function public.mark_recipient_quoted();

-- =============================================================================================
-- 5. Audit triggers: sensitive tables write audit_log (who, what, before, after).
-- =============================================================================================
create function public.audit_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_before jsonb;
  v_after jsonb;
  v_omit text;
  v_row jsonb;
begin
  if tg_op in ('UPDATE', 'DELETE') then v_old := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_new := to_jsonb(new); end if;

  -- Private columns named in the trigger arguments are never copied into the log.
  if tg_nargs > 0 then
    foreach v_omit in array tg_argv loop
      v_old := v_old - v_omit;
      v_new := v_new - v_omit;
    end loop;
  end if;

  if tg_op = 'UPDATE' then
    -- Keep only the columns that changed.
    select jsonb_object_agg(k, v_old -> k), jsonb_object_agg(k, v_new -> k)
      into v_before, v_after
      from jsonb_object_keys(v_new) as k
     where k <> 'updated_at' and (v_new -> k) is distinct from (v_old -> k);
    if v_after is null then
      return new;
    end if;
  else
    v_before := v_old;
    v_after := v_new;
  end if;

  v_row := coalesce(v_new, v_old);
  insert into public.audit_log (actor_id, action, target_type, target_id, before, after)
  values (
    (select auth.uid()),
    lower(tg_op) || ' ' || tg_table_name,
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key', concat_ws(':', v_row ->> 'user_id', v_row ->> 'role')),
    v_before,
    v_after
  );
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger audit_creators after insert or update or delete on public.creators
  for each row execute function public.audit_changes('contact_email', 'whatsapp_e164');
create trigger audit_user_roles after insert or update or delete on public.user_roles
  for each row execute function public.audit_changes();
create trigger audit_app_settings after insert or update or delete on public.app_settings
  for each row execute function public.audit_changes();
create trigger audit_categories after insert or update or delete on public.categories
  for each row execute function public.audit_changes();
create trigger audit_services after insert or update or delete on public.services
  for each row execute function public.audit_changes();
create trigger audit_styles after insert or update or delete on public.styles
  for each row execute function public.audit_changes();
create trigger audit_occasions after insert or update or delete on public.occasions
  for each row execute function public.audit_changes();
create trigger audit_locations after insert or update or delete on public.locations
  for each row execute function public.audit_changes();
create trigger audit_budget_bands after insert or update or delete on public.budget_bands
  for each row execute function public.audit_changes();
create trigger audit_consent_texts after insert or update or delete on public.consent_texts
  for each row execute function public.audit_changes();
create trigger audit_enquiry_form_definitions after insert or update or delete on public.enquiry_form_definitions
  for each row execute function public.audit_changes();
create trigger audit_verification_requests after insert or update or delete on public.verification_requests
  for each row execute function public.audit_changes();
create trigger audit_verification_checks after insert or update or delete on public.verification_checks
  for each row execute function public.audit_changes('private_notes');
create trigger audit_reports after update or delete on public.reports
  for each row execute function public.audit_changes();
-- Portfolio items: only moderation decisions are logged (approve, reject, remove).
create trigger audit_portfolio_moderation after update of moderation_status, reject_reason on public.portfolio_items
  for each row execute function public.audit_changes('original_path', 'before_path', 'after_path', 'blur_data_url', 'variants');

-- Admin actions that are not a plain table change (for example "viewed a verification document")
-- write their own entry through this function.
create function public.log_admin_action(
  p_action text,
  p_target_type text default null,
  p_target_id text default null,
  p_before jsonb default null,
  p_after jsonb default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if public.is_api_caller() and not public.is_admin() then
    raise exception 'Only an admin can write to the audit log' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, action, target_type, target_id, before, after)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, p_before, p_after)
  returning id into v_id;
  return v_id;
end;
$$;

-- =============================================================================================
-- 6. Demo purge (pnpm db:purge-demo). Deletes every flagged demo creator and demo account.
-- =============================================================================================
create function public.purge_demo_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creators integer;
  v_users integer;
  v_remaining integer;
begin
  delete from public.creators where is_demo;
  get diagnostics v_creators = row_count;

  -- Deleting the sign-in account removes the profile, roles and everything that hangs off them.
  delete from auth.users where id in (select id from public.profiles where is_demo);
  get diagnostics v_users = row_count;

  select (select count(*) from public.creators where is_demo)
       + (select count(*) from public.profiles where is_demo)
    into v_remaining;

  insert into public.audit_log (actor_id, action, target_type, after)
  values (null, 'purge demo data', 'demo', jsonb_build_object('creators', v_creators, 'accounts', v_users, 'remaining', v_remaining));

  return jsonb_build_object('creators_deleted', v_creators, 'accounts_deleted', v_users, 'demo_rows_remaining', v_remaining);
end;
$$;
