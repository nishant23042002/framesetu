-- What a creator decides about their own public page: the order of its parts, which parts are shown, the cover
-- photo, and a switch that takes the page off the website for a while. Additive only: nothing is removed.

alter table public.creators
  add column page_layout jsonb not null default '{}'::jsonb
    check (jsonb_typeof(page_layout) = 'object' and pg_column_size(page_layout) <= 2000),
  add column cover_item_id uuid references public.portfolio_items (id) on delete set null,
  add column paused_at timestamptz;

comment on column public.creators.page_layout is
  'The creator''s choice for their public page: {"order": [section...], "hidden": [section...]}.';
comment on column public.creators.cover_item_id is
  'The photo at the top of the public page. Empty means the first approved photo.';
comment on column public.creators.paused_at is
  'Set by the creator to hide their own page. Nothing is deleted. The team''s own hiding is status = suspended.';

-- A cover must be one of the creator's own approved photos.
create function public.guard_creator_cover()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cover_item_id is distinct from old.cover_item_id and new.cover_item_id is not null
     and not exists (
       select 1 from public.portfolio_items i
       where i.id = new.cover_item_id and i.creator_id = new.id and i.moderation_status = 'approved'
     ) then
    raise exception 'The cover must be one of your approved photos' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_creator_cover() from public, anon, authenticated;
create trigger creators_cover_guard before update of cover_item_id on public.creators
  for each row execute function public.guard_creator_cover();

-- The public view: a paused creator is left out (and with it their photos, packages and places, which all read
-- through this view), and the page's order and cover travel with it.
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
  case when c.is_demo or c.logo_reviewed_at is not null then c.logo_path end as logo_path,
  c.page_layout,
  c.cover_item_id
from public.creators c
where c.status = 'approved'
  and c.paused_at is null
  and (not c.is_demo or public.app_env() <> 'production')
  and (c.is_demo or public.has_active_subscription(c.id));
