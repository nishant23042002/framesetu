-- FRAMESETU: what a creator needs to build and publish their own page.
--
--   1. Two JSON columns on creators for the Creator Studio fields that have no column yet (Marathi About, price
--      unit, two base towns, gear, team size, styles, courses, social links; and the private phone numbers).
--      The public one is shown on the profile page through public_creators; the private one never is.
--      When a field proves important enough to filter by, it moves to a real column in a later migration.
--   2. Two storage buckets for portfolio photos. Originals are private (no rule at all: only the server reads or
--      writes them). The public bucket holds the resized copies that the website shows; their names are random
--      and they are only linked from public views after a moderator approves the photo.

alter table public.creators
  add column public_details jsonb not null default '{}'
    check (jsonb_typeof(public_details) = 'object' and pg_column_size(public_details) < 20000),
  add column private_details jsonb not null default '{}'
    check (jsonb_typeof(private_details) = 'object' and pg_column_size(private_details) < 5000);

comment on column public.creators.public_details is 'Shown on the public profile through public_creators. Never put a phone number or email here.';
comment on column public.creators.private_details is 'Private. Phone numbers and call/WhatsApp choices. Never in a public view, left out of the audit log.';

-- The audit trigger must not copy the private column into the log.
drop trigger audit_creators on public.creators;
create trigger audit_creators after insert or update or delete on public.creators
  for each row execute function public.audit_changes('contact_email', 'whatsapp_e164', 'private_details');

-- Add public_details to the public view (columns are listed by name, so nothing else leaks).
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
  c.public_details
from public.creators c
where c.status = 'approved'
  and (not c.is_demo or public.app_env() <> 'production');

-- Portfolio storage. Photos up to 12 MB in, as JPEG, PNG or WebP (phones' HEIC is converted on the phone or refused
-- with a clear message). The server resizes and re-encodes everything, so what is served is never the raw upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('portfolio-originals', 'portfolio-originals', false, 12582912, array['image/jpeg', 'image/png', 'image/webp']),
  ('portfolio-public', 'portfolio-public', true, 4194304, array['image/webp'])
on conflict (id) do nothing;
