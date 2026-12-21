-- FRAMESETU database, part 3 of 8: taxonomy (admin-managed; nothing is hard-coded in the app).
-- docs/BLUEPRINT-TECHNICAL.md section 1.2 "Taxonomy".

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.categories (id) on delete restrict,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       public.i18n_text not null,
  sort       integer not null default 0,
  visible    boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- A service has one primary category (creator type, delivery mode and style are separate dimensions).
create table public.services (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories (id) on delete restrict,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name         public.i18n_text not null,
  sort         integer not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index services_category_idx on public.services (category_id, sort);
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- Controlled vocabulary: styles are chosen from this list, never typed as free text.
create table public.styles (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       public.i18n_text not null,
  sort       integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger styles_set_updated_at before update on public.styles
  for each row execute function public.set_updated_at();

create table public.category_styles (
  category_id  uuid not null references public.categories (id) on delete cascade,
  style_id     uuid not null references public.styles (id) on delete cascade,
  primary key (category_id, style_id)
);
create index category_styles_style_idx on public.category_styles (style_id);

create table public.occasions (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       public.i18n_text not null,
  sort       integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger occasions_set_updated_at before update on public.occasions
  for each row execute function public.set_updated_at();

-- A flexible tree. A city may span districts, so no boundary is asserted; the client verifies the data.
create table public.locations (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.locations (id) on delete restrict,
  type       public.location_type not null,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       public.i18n_text not null,
  sort       integer not null default 0,
  visible    boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id is distinct from id)
);
create index locations_parent_idx on public.locations (parent_id);
create trigger locations_set_updated_at before update on public.locations
  for each row execute function public.set_updated_at();

-- Search words that point at one taxonomy entry: "mehndi" for Mehendi, "sakharpuda" for Engagement.
-- Terms are stored lower case. Feeds search from M2b.
create table public.synonyms (
  term         text not null check (term = lower(term) and length(btrim(term)) > 0),
  entity_type  text not null check (entity_type in ('category', 'service', 'style', 'occasion', 'location')),
  entity_id    uuid not null,
  primary key (term, entity_type, entity_id)
);
create index synonyms_entity_idx on public.synonyms (entity_type, entity_id);
create index synonyms_term_trgm_idx on public.synonyms using gin (term extensions.gin_trgm_ops);

-- Editable budget bands. They start as flagged drafts (is_draft) until the client confirms them;
-- drafts are hidden from visitors in production.
create table public.budget_bands (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories (id) on delete cascade,
  min_minor    bigint not null check (min_minor >= 0),
  max_minor    bigint check (max_minor is null or max_minor > min_minor),
  currency     char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  label        public.i18n_text not null,
  sort         integer not null default 0,
  is_draft     boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index budget_bands_category_idx on public.budget_bands (category_id, sort);
create trigger budget_bands_set_updated_at before update on public.budget_bands
  for each row execute function public.set_updated_at();
