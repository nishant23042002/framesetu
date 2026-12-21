-- FRAMESETU database, part 4 of 8: creators and their work.
-- docs/BLUEPRINT-TECHNICAL.md section 1.2 "Creators and their work".

-- ---------------------------------------------------------------------------------------------
-- creators. Creators can edit their own profile fields but never status, verification_* or
-- is_demo: a trigger enforces that ("functions_and_triggers") and so do the security rules.
-- contact_email and whatsapp_e164 are private: they are not in any public view.
-- ---------------------------------------------------------------------------------------------
create table public.creators (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null unique references public.profiles (id) on delete cascade,
  type                 public.creator_type not null,
  business_name        text not null check (length(btrim(business_name)) between 2 and 120),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  tagline              text check (length(tagline) <= 160),
  about                text check (length(about) <= 4000),
  -- Creator-written text is plain text plus the language it is written in.
  lang                 text not null default 'en' check (lang in ('en', 'mr', 'hi')),
  status               public.creator_status not null default 'draft',
  status_reason        text,
  verification_level   public.verification_level not null default 'listed',
  verified_at          timestamptz,
  verified_method      text,
  verified_until       timestamptz,
  experience_years     smallint check (experience_years between 0 and 80),
  languages            text[] not null default '{}',
  contact_email        text check (contact_email = lower(contact_email) and position('@' in contact_email) > 1),
  whatsapp_e164        text check (whatsapp_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  whatsapp_consent_at  timestamptz,
  rights_declared_at   timestamptz,
  rights_text_version  text,
  is_demo              boolean not null default false,
  approved_at          timestamptz,
  approved_by          uuid,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (whatsapp_e164 is null or whatsapp_consent_at is not null),
  check (verification_level = 'listed' or verified_at is not null)
);
create index creators_status_level_idx on public.creators (status, verification_level);
create trigger creators_set_updated_at before update on public.creators
  for each row execute function public.set_updated_at();

comment on column public.creators.whatsapp_e164 is 'Private. Shown to a customer only after the creator accepts their enquiry.';
comment on column public.creators.contact_email is 'Private. Never in a public view.';

create table public.creator_categories (
  creator_id   uuid not null references public.creators (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete restrict,
  primary key (creator_id, category_id)
);
create index creator_categories_category_idx on public.creator_categories (category_id);

create table public.creator_services (
  creator_id        uuid not null references public.creators (id) on delete cascade,
  service_id        uuid not null references public.services (id) on delete restrict,
  from_price_minor  bigint check (from_price_minor is null or from_price_minor >= 0),
  delivery_modes    public.delivery_mode[] not null default '{}',
  primary key (creator_id, service_id)
);
create index creator_services_service_idx on public.creator_services (service_id);

-- Salons use kind = 'menu_item' rows for their service menu.
create table public.packages (
  id                uuid primary key default gen_random_uuid(),
  creator_id        uuid not null references public.creators (id) on delete cascade,
  service_id        uuid references public.services (id) on delete set null,
  kind              text not null default 'package' check (kind in ('package', 'menu_item')),
  name              text not null check (length(btrim(name)) between 1 and 120),
  description       text check (length(description) <= 1000),
  price_minor       bigint check (price_minor is null or price_minor >= 0),
  currency          char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  duration_minutes  integer check (duration_minutes is null or duration_minutes > 0),
  inclusions        jsonb not null default '[]',
  travel_fee_minor  bigint check (travel_fee_minor is null or travel_fee_minor >= 0),
  sort              integer not null default 0,
  active            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index packages_creator_idx on public.packages (creator_id, sort);
create trigger packages_set_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

-- Areas served; the primary one forms the profile address.
create table public.creator_areas (
  creator_id   uuid not null references public.creators (id) on delete cascade,
  location_id  uuid not null references public.locations (id) on delete restrict,
  is_primary   boolean not null default false,
  primary key (creator_id, location_id)
);
create index creator_areas_location_idx on public.creator_areas (location_id);
create unique index creator_areas_one_primary_idx on public.creator_areas (creator_id) where is_primary;

-- Simple availability: weekly hours plus blocked dates. weekday 0 = Sunday ... 6 = Saturday.
create table public.availability_weekly (
  creator_id  uuid not null references public.creators (id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),
  opens       time,
  closes      time,
  closed      boolean not null default false,
  primary key (creator_id, weekday),
  check (closed or (opens is not null and closes is not null and opens < closes))
);

create table public.availability_blocks (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators (id) on delete cascade,
  date_from  date not null,
  date_to    date not null,
  note       text check (length(note) <= 200),
  check (date_to >= date_from)
);
create index availability_blocks_creator_idx on public.availability_blocks (creator_id, date_from);

-- ---------------------------------------------------------------------------------------------
-- albums and portfolio items
-- ---------------------------------------------------------------------------------------------
-- The prompt's "shoot name, place, occasion, style".
create table public.albums (
  id             uuid primary key default gen_random_uuid(),
  creator_id     uuid not null references public.creators (id) on delete cascade,
  title          text not null check (length(btrim(title)) between 1 and 120),
  shoot_date     date,
  location_id    uuid references public.locations (id) on delete set null,
  occasion_id    uuid references public.occasions (id) on delete set null,
  service_id     uuid references public.services (id) on delete set null,
  style_id       uuid references public.styles (id) on delete set null,
  cover_item_id  uuid,
  sort           integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index albums_creator_idx on public.albums (creator_id, sort);
create trigger albums_set_updated_at before update on public.albums
  for each row execute function public.set_updated_at();

-- Before/after is one row with two images. A video row stores the link, the provider and a cover.
create table public.portfolio_items (
  id                 uuid primary key default gen_random_uuid(),
  album_id           uuid references public.albums (id) on delete set null,
  creator_id         uuid not null references public.creators (id) on delete cascade,
  kind               public.media_kind not null default 'image',
  -- Private storage path of the original upload; never in a public view.
  original_path      text,
  variants           jsonb not null default '{}',
  width              integer check (width is null or width > 0),
  height             integer check (height is null or height > 0),
  focal_x            real check (focal_x is null or focal_x between 0 and 1),
  focal_y            real check (focal_y is null or focal_y between 0 and 1),
  blur_data_url      text,
  alt_text           text check (length(alt_text) <= 300),
  style_id           uuid references public.styles (id) on delete set null,
  occasion_id        uuid references public.occasions (id) on delete set null,
  location_id        uuid references public.locations (id) on delete set null,
  service_id         uuid references public.services (id) on delete set null,
  before_path        text,
  after_path         text,
  video_provider     text check (video_provider in ('youtube', 'vimeo', 'instagram')),
  video_id           text,
  video_url          text,
  moderation_status  public.moderation_status not null default 'uploading',
  reject_reason      text,
  -- Spots duplicates and re-uploads of rejected work.
  content_hash       text,
  sort               integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- A photo cannot be approved without alt text.
  constraint portfolio_items_alt_text_when_approved
    check (moderation_status <> 'approved' or length(btrim(coalesce(alt_text, ''))) > 0),
  constraint portfolio_items_before_after_paths
    check (kind <> 'before_after' or (before_path is not null and after_path is not null)),
  constraint portfolio_items_video_fields
    check (kind <> 'video' or (video_provider is not null and video_id is not null and video_url is not null))
);
create index portfolio_items_creator_status_idx on public.portfolio_items (creator_id, moderation_status);
create index portfolio_items_album_idx on public.portfolio_items (album_id, sort);
create index portfolio_items_hash_idx on public.portfolio_items (content_hash) where content_hash is not null;
create index portfolio_items_style_idx on public.portfolio_items (style_id) where moderation_status = 'approved';
create trigger portfolio_items_set_updated_at before update on public.portfolio_items
  for each row execute function public.set_updated_at();

alter table public.albums
  add constraint albums_cover_item_fk foreign key (cover_item_id)
  references public.portfolio_items (id) on delete set null;

-- ---------------------------------------------------------------------------------------------
-- reports: "Report profile" and "Report image". Response target: 2 working days.
-- Visitors are not signed in, so reports are written by the server (after a bot check and a rate
-- limit), never straight from the browser.
-- ---------------------------------------------------------------------------------------------
create table public.reports (
  id                uuid primary key default gen_random_uuid(),
  target_type       text not null check (target_type in ('creator', 'item')),
  target_id         uuid not null,
  reason            text not null check (length(btrim(reason)) between 1 and 80),
  details           text check (length(details) <= 2000),
  reporter_contact  text check (length(reporter_contact) <= 200),
  status            public.report_status not null default 'open',
  due_at            timestamptz not null default (now() + interval '2 days'),
  handled_by        uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index reports_status_due_idx on public.reports (status, due_at);
create index reports_target_idx on public.reports (target_type, target_id);
create trigger reports_set_updated_at before update on public.reports
  for each row execute function public.set_updated_at();
