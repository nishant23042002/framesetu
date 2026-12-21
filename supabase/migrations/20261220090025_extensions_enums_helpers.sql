-- FRAMESETU database, part 1 of 8: extensions, enums and small helpers.
-- Plan: docs/BLUEPRINT-TECHNICAL.md section 1 (data model) and section 2 (access rules).
--
-- Conventions used in every migration:
--   * ids are uuid; times are timestamptz; money is an integer in minor units (paise) plus a currency code;
--   * text that visitors read in the taxonomy is jsonb keyed by language ({"en": "Wedding", "mr": "..."}), "en" required;
--   * text that creators write is plain text plus a "lang" column;
--   * every function has a fixed search_path, and every function that runs with the owner's rights
--     ("security definer") is closed to the public roles unless a migration grants it on purpose.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------------------------
-- Enums (section 1.1)
-- ---------------------------------------------------------------------------------------------
create type public.app_role            as enum ('customer', 'creator', 'moderator', 'verifier', 'admin');
create type public.creator_type        as enum ('individual', 'studio', 'salon_parlour');
create type public.creator_status      as enum ('draft', 'pending', 'approved', 'rejected', 'suspended');
-- "Top rated" is shown later from genuine reviews and is not stored.
create type public.verification_level  as enum ('listed', 'verified');
create type public.delivery_mode       as enum ('studio', 'on_location', 'home_visit');
create type public.media_kind          as enum ('image', 'video', 'before_after');
create type public.moderation_status   as enum ('uploading', 'processing', 'pending', 'approved', 'rejected', 'removed');
create type public.location_type       as enum ('country', 'state', 'region', 'city', 'area');
create type public.recipient_status    as enum ('sent', 'viewed', 'accepted', 'declined', 'quoted', 'booked', 'closed', 'expired');
create type public.enquiry_status      as enum ('open', 'chosen', 'closed', 'expired');
create type public.job_status          as enum ('queued', 'running', 'done', 'failed');
create type public.report_status       as enum ('open', 'reviewing', 'actioned', 'dismissed');

-- ---------------------------------------------------------------------------------------------
-- Translatable text: a JSON object keyed by language, with "en" required.
-- ---------------------------------------------------------------------------------------------
create domain public.i18n_text as jsonb
  constraint i18n_text_shape check (
    jsonb_typeof(value) = 'object'
    and jsonb_typeof(value -> 'en') = 'string'
    and length(btrim(value ->> 'en')) > 0
  );

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------
-- Keeps updated_at honest on every table that has it.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- True when the statement comes in through the web API as a visitor or a signed-in person. The
-- server's own service key, the database owner and our security-definer functions are not API callers.
-- Guard triggers use this to restrict people without getting in the way of the server.
create function public.is_api_caller()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('anon', 'authenticated')
$$;
