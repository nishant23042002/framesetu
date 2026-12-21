-- FRAMESETU database, part 2 of 8: people, settings, audit log, rate limits, jobs, counts.
-- docs/BLUEPRINT-TECHNICAL.md section 1.2 "People and settings".

-- ---------------------------------------------------------------------------------------------
-- profiles: one row per sign-in account (id = the Supabase Auth user id).
-- Created by a trigger when someone signs up (see "functions_and_triggers").
-- ---------------------------------------------------------------------------------------------
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  -- One account per mobile number. Empty in email-fallback mode (see BLUEPRINT.md section 7, item 4).
  phone_e164         text unique check (phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  phone_verified_at  timestamptz,
  email              text check (email = lower(email) and position('@' in email) > 1),
  email_verified_at  timestamptz,
  full_name          text check (length(full_name) <= 120),
  locale             text not null default 'en' check (locale in ('en', 'mr', 'hi')),
  -- Flagged demo account (development and staging only; refused in production).
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (email) where email is not null;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

comment on table public.profiles is 'One row per sign-in account. phone_e164 is private: never exposed through a public view.';

-- ---------------------------------------------------------------------------------------------
-- user_roles: several roles per person allowed. Everyone is a customer; the others are granted.
-- ---------------------------------------------------------------------------------------------
create table public.user_roles (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.app_role not null,
  granted_by  uuid,
  granted_at  timestamptz not null default now(),
  primary key (user_id, role)
);
create index user_roles_role_idx on public.user_roles (role);

-- ---------------------------------------------------------------------------------------------
-- app_settings: admin-editable switches and numbers. "environment" guards demo data.
-- ---------------------------------------------------------------------------------------------
create table public.app_settings (
  key          text primary key check (key ~ '^[a-z0-9_.]+$'),
  value        jsonb not null,
  description  text,
  updated_by   uuid,
  updated_at   timestamptz not null default now()
);
create trigger app_settings_set_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();

-- Defaults come from docs/BLUEPRINT-TECHNICAL.md sections 2.1, 3.1 and 3.2.
-- "environment" starts as production on purpose: a database nobody configured refuses demo data.
-- The local seed (supabase/seed/00_local_environment.sql) sets it to "local".
insert into public.app_settings (key, value, description) values
  ('environment',              '"production"',  'local, staging or production. Production refuses demo data. Only the database owner can change it.'),
  ('visibility_threshold',     '3',             'A category or place with fewer approved creators than this stays hidden from visitors.'),
  ('otp_required',             'true',          'Customers must verify a mobile number before an enquiry is sent.'),
  ('max_recipients',           '3',             'Most creators one enquiry can go to.'),
  ('daily_enquiry_cap',        '3',             'Most enquiries one verified number can send in 24 hours.'),
  ('duplicate_window_days',    '7',             'Same number, creator and service inside this many days shows a duplicate warning.'),
  ('reminder_hours',           '[12, 24]',      'Hours after sending when an unanswered creator is reminded.'),
  ('expiry_hours',             '72',            'An unanswered enquiry expires after this many hours.'),
  ('min_portfolio_items',      '8',             'Portfolio items a creator needs before submitting for approval.'),
  ('daily_upload_limit',       '60',            'Most photos one creator can upload in a day.'),
  ('verification_recheck_months', '12',         'Verified creators are re-checked this often.'),
  ('otp.length',               '6',             'Digits in a sign-in code.'),
  ('otp.valid_minutes',        '5',             'Minutes a sign-in code works.'),
  ('otp.max_wrong_tries',      '5',             'Wrong tries before a new code is needed.'),
  ('otp.resend_seconds',       '30',            'Seconds before another code can be requested.'),
  ('otp.max_codes_per_hour',   '5',             'Most codes one number can be sent in an hour.'),
  ('session.customer_days',    '30',            'How long a customer or creator stays signed in on a device.'),
  ('session.admin_hours',      '12',            'How long an admin, moderator or verifier stays signed in.'),
  ('session.fresh_otp_minutes','5',             'A sensitive admin action needs a sign-in code entered this recently.'),
  ('report_response_days',     '2',             'Working days to answer a report (target).'),
  ('taxonomy.confirmed_by_client', 'false',     'The categories, services, styles, occasions and places are the starter lists. The client confirms them.');

-- ---------------------------------------------------------------------------------------------
-- audit_log: append only. Nobody can update or delete a row (triggers and revoked rights).
-- No foreign key on purpose: the log must survive the deletion of the person it names.
-- ---------------------------------------------------------------------------------------------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid,
  action       text not null,
  target_type  text,
  target_id    text,
  before       jsonb,
  after        jsonb,
  at           timestamptz not null default now(),
  ip_hash      text
);
create index audit_log_at_idx on public.audit_log (at desc);
create index audit_log_target_idx on public.audit_log (target_type, target_id);
create index audit_log_actor_idx on public.audit_log (actor_id);

-- ---------------------------------------------------------------------------------------------
-- rate_limits: counters used only by check_rate_limit(). No access for web visitors.
-- ---------------------------------------------------------------------------------------------
create table public.rate_limits (
  bucket        text not null,
  window_start  timestamptz not null,
  count         integer not null default 0,
  primary key (bucket, window_start)
);
create index rate_limits_window_idx on public.rate_limits (window_start);

-- ---------------------------------------------------------------------------------------------
-- otp_issues: when the latest sign-in code was sent to a number or email. The app refuses a code older
-- than 5 minutes (otp.valid_minutes) even when Supabase's own SMS setting is longer (the local CLI fixes
-- it at 100 minutes; on a hosted project it is a dashboard setting, to be set to 300 seconds).
-- Server only: no access for web visitors.
-- ---------------------------------------------------------------------------------------------
create table public.otp_issues (
  target     text primary key,
  issued_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------
-- jobs: cron picks due rows; every handler is safe to run twice.
-- ---------------------------------------------------------------------------------------------
create table public.jobs (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null,
  payload     jsonb not null default '{}',
  run_at      timestamptz not null default now(),
  status      public.job_status not null default 'queued',
  attempts    integer not null default 0,
  last_error  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index jobs_due_idx on public.jobs (status, run_at);
create trigger jobs_set_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- daily_counts: simple site counts. No cookies, no personal data.
-- ---------------------------------------------------------------------------------------------
create table public.daily_counts (
  day     date not null,
  metric  text not null,
  key     text not null default '',
  count   bigint not null default 0,
  primary key (day, metric, key)
);

-- ---------------------------------------------------------------------------------------------
-- dev_outbox: sign-in codes written by the DevOutbox provider so a developer can read them.
-- Development and staging only: the web page 404s in production and the trigger below refuses
-- inserts when app_settings.environment is "production" (created in "functions_and_triggers").
-- ---------------------------------------------------------------------------------------------
create table public.dev_outbox (
  id          uuid primary key default gen_random_uuid(),
  channel     text not null check (channel in ('sms', 'email')),
  recipient   text not null,
  code        text not null,
  message     text,
  created_at  timestamptz not null default now()
);
create index dev_outbox_created_idx on public.dev_outbox (created_at desc);
