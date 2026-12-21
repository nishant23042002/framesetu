-- FRAMESETU database, part 5 of 8: verification, consent and enquiries.
-- docs/BLUEPRINT-TECHNICAL.md section 1.2 "Verification" and "Enquiries".
-- Phase 2 (designed, not created): reviews (one per completed enquiry_recipient, with moderation)
-- and a computed "top rated" view. See docs/BLUEPRINT-TECHNICAL.md section 1.2, last paragraph.

-- ---------------------------------------------------------------------------------------------
-- Verification (Listed -> Verified). ID files live in a private bucket and are deleted after the
-- decision; only this record stays. Aadhaar numbers are never collected.
-- ---------------------------------------------------------------------------------------------
create table public.verification_requests (
  id            uuid primary key default gen_random_uuid(),
  creator_id    uuid not null references public.creators (id) on delete cascade,
  status        text not null default 'requested' check (status in ('requested', 'in_review', 'verified', 'declined', 'revoked')),
  requested_at  timestamptz not null default now(),
  decided_at    timestamptz,
  decided_by    uuid
);
create index verification_requests_creator_idx on public.verification_requests (creator_id, requested_at desc);
create index verification_requests_open_idx on public.verification_requests (status) where status in ('requested', 'in_review');

create table public.verification_checks (
  id                   uuid primary key default gen_random_uuid(),
  request_id           uuid not null references public.verification_requests (id) on delete cascade,
  kind                 text not null check (kind in ('id', 'portfolio_ownership', 'reverse_image', 'business_presence', 'reference')),
  result               text not null default 'pending' check (result in ('pending', 'pass', 'fail')),
  method               text,
  checked_by           uuid,
  checked_at           timestamptz,
  -- Private: verifier and admin only.
  private_notes        text,
  evidence_deleted_at  timestamptz
);
create index verification_checks_request_idx on public.verification_checks (request_id);

-- ---------------------------------------------------------------------------------------------
-- Consent: the exact wording shown, versioned, and the record of who accepted it.
-- ---------------------------------------------------------------------------------------------
create table public.consent_texts (
  kind            text not null check (kind in ('enquiry_sharing', 'creator_rights', 'whatsapp_contact')),
  version         text not null,
  text            public.i18n_text not null,
  effective_from  timestamptz not null default now(),
  primary key (kind, version)
);

create table public.consent_records (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  kind          text not null,
  text_version  text not null,
  -- Hash of the exact text shown, so the wording can be proven later.
  text_hash     text not null,
  accepted_at   timestamptz not null default now(),
  ip_hash       text,
  foreign key (kind, text_version) references public.consent_texts (kind, version)
);
create index consent_records_user_idx on public.consent_records (user_id, accepted_at desc);

-- ---------------------------------------------------------------------------------------------
-- Enquiry forms are data: a versioned list of fields (type, label, required, options, showIf).
-- One Zod schema is built from the definition and used in the browser and on the server.
-- ---------------------------------------------------------------------------------------------
create table public.enquiry_form_definitions (
  id           uuid primary key default gen_random_uuid(),
  key          text not null check (key ~ '^[a-z0-9_]+$'),
  version      integer not null check (version > 0),
  -- null = the base form.
  category_id  uuid references public.categories (id) on delete restrict,
  fields       jsonb not null check (jsonb_typeof(fields) = 'array'),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (key, version)
);

-- A short public code such as FS-7K3M9Q (no letters that look alike).
create function public.generate_enquiry_reference()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := 'FS-';
  i integer;
begin
  for i in 1..6 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1);
  end loop;
  return result;
end;
$$;

create table public.enquiries (
  id                   uuid primary key default gen_random_uuid(),
  reference            text not null unique default public.generate_enquiry_reference(),
  customer_user_id     uuid not null references public.profiles (id) on delete cascade,
  -- Private until the creator accepts: phone, full name, WhatsApp and email.
  phone_e164           text check (phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  phone_verified       boolean not null default false,
  first_name           text not null check (length(btrim(first_name)) between 1 and 60),
  full_name            text check (length(full_name) <= 120),
  email                text check (email = lower(email) and position('@' in email) > 1),
  whatsapp_e164        text check (whatsapp_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  form_definition_id   uuid references public.enquiry_form_definitions (id) on delete restrict,
  form_version         integer,
  service_id           uuid references public.services (id) on delete set null,
  occasion_id          uuid references public.occasions (id) on delete set null,
  event_date           date,
  event_location_id    uuid references public.locations (id) on delete set null,
  event_location_text  text check (length(event_location_text) <= 200),
  budget_band_id       uuid references public.budget_bands (id) on delete set null,
  budget_min_minor     bigint check (budget_min_minor is null or budget_min_minor >= 0),
  budget_max_minor     bigint check (budget_max_minor is null or budget_max_minor >= 0),
  currency             char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  style_id             uuid references public.styles (id) on delete set null,
  answers              jsonb not null default '{}',
  status               public.enquiry_status not null default 'open',
  consent_id           uuid references public.consent_records (id) on delete restrict,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (budget_max_minor is null or budget_min_minor is null or budget_max_minor >= budget_min_minor)
);
create index enquiries_customer_idx on public.enquiries (customer_user_id, created_at desc);
create index enquiries_phone_idx on public.enquiries (phone_e164, created_at desc);
create trigger enquiries_set_updated_at before update on public.enquiries
  for each row execute function public.set_updated_at();

create table public.enquiry_recipients (
  id                   uuid primary key default gen_random_uuid(),
  enquiry_id           uuid not null references public.enquiries (id) on delete cascade,
  creator_id           uuid not null references public.creators (id) on delete cascade,
  status               public.recipient_status not null default 'sent',
  sent_at              timestamptz not null default now(),
  viewed_at            timestamptz,
  responded_at         timestamptz,
  remind_12h_at        timestamptz,
  remind_24h_at        timestamptz,
  expires_at           timestamptz,
  contact_unlocked_at  timestamptz,
  unique (enquiry_id, creator_id)
);
create index enquiry_recipients_creator_idx on public.enquiry_recipients (creator_id, status);
create index enquiry_recipients_due_idx on public.enquiry_recipients (status, expires_at);

create table public.quotes (
  id            uuid primary key default gen_random_uuid(),
  recipient_id  uuid not null references public.enquiry_recipients (id) on delete cascade,
  amount_minor  bigint not null check (amount_minor >= 0),
  currency      char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  inclusions    jsonb not null default '[]',
  message       text check (length(message) <= 2000),
  -- Required. A trigger checks it is in the future when the quote is created.
  valid_until   timestamptz not null,
  created_at    timestamptz not null default now()
);
create index quotes_recipient_idx on public.quotes (recipient_id, created_at desc);

-- The creators named in a consent (they, and only they, receive the enquiry).
create table public.consent_recipients (
  consent_id  uuid not null references public.consent_records (id) on delete cascade,
  creator_id  uuid not null references public.creators (id) on delete cascade,
  primary key (consent_id, creator_id)
);

-- A secure link to an enquiry. Only the hash is stored.
create table public.tracking_tokens (
  enquiry_id  uuid not null references public.enquiries (id) on delete cascade,
  token_hash  text not null primary key,
  expires_at  timestamptz not null
);
create index tracking_tokens_enquiry_idx on public.tracking_tokens (enquiry_id);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  channel     text not null check (channel in ('in_app', 'email')),
  template    text not null,
  payload     jsonb not null default '{}',
  status      text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'read')),
  sent_at     timestamptz,
  error       text,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
