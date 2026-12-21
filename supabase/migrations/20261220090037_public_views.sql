-- FRAMESETU database, part 8 of 8: public views.
-- docs/BLUEPRINT-TECHNICAL.md section 2.2.
--
-- These views run with their owner's rights (the default for a view), on purpose: visitors have no
-- rights on the creators, portfolio or enquiry tables at all, and these views are the only door.
-- Each one lists its columns by name, so a column added to a table later stays private until someone
-- adds it here. security_barrier stops a clever query from reading rows the view filters out.
--
-- Left out of every public view: phone, email, WhatsApp, user_id, status and verification fields,
-- original file paths, moderation fields and the demo-purge machinery.

-- ---------------------------------------------------------------------------------------------
-- Creators
-- ---------------------------------------------------------------------------------------------
-- Approved creators only. Demo creators show (with is_demo = true so pages can label and noindex
-- them) everywhere except production, where demo rows cannot exist and are hidden even if one did.
create view public.public_creators with (security_barrier = true) as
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
  c.approved_at
from public.creators c
where c.status = 'approved'
  and (not c.is_demo or public.app_env() <> 'production');

create view public.public_creator_categories with (security_barrier = true) as
select cc.creator_id, cc.category_id
from public.creator_categories cc
join public.public_creators pc on pc.id = cc.creator_id;

create view public.public_creator_services with (security_barrier = true) as
select cs.creator_id, cs.service_id, cs.from_price_minor, cs.delivery_modes
from public.creator_services cs
join public.public_creators pc on pc.id = cs.creator_id;

create view public.public_packages with (security_barrier = true) as
select p.id, p.creator_id, p.service_id, p.kind, p.name, p.description, p.price_minor, p.currency,
       p.duration_minutes, p.inclusions, p.travel_fee_minor, p.sort
from public.packages p
join public.public_creators pc on pc.id = p.creator_id
where p.active;

create view public.public_creator_areas with (security_barrier = true) as
select ca.creator_id, ca.location_id, ca.is_primary
from public.creator_areas ca
join public.public_creators pc on pc.id = ca.creator_id;

create view public.public_availability_weekly with (security_barrier = true) as
select aw.creator_id, aw.weekday, aw.opens, aw.closes, aw.closed
from public.availability_weekly aw
join public.public_creators pc on pc.id = aw.creator_id;

-- Blocked dates, without the creator's private note.
create view public.public_availability_blocks with (security_barrier = true) as
select ab.id, ab.creator_id, ab.date_from, ab.date_to
from public.availability_blocks ab
join public.public_creators pc on pc.id = ab.creator_id;

-- Approved work only. Original and before/after file paths, the content hash and every moderation
-- field stay private; the public picture files are listed in "variants".
create view public.public_portfolio_items with (security_barrier = true) as
select
  i.id, i.album_id, i.creator_id, i.kind, i.variants, i.width, i.height, i.focal_x, i.focal_y,
  i.blur_data_url, i.alt_text, i.style_id, i.occasion_id, i.location_id, i.service_id,
  i.video_provider, i.video_id, i.video_url, i.sort, i.created_at
from public.portfolio_items i
join public.public_creators pc on pc.id = i.creator_id
where i.moderation_status = 'approved';

-- Albums that have at least one approved item.
create view public.public_albums with (security_barrier = true) as
select
  a.id, a.creator_id, a.title, a.shoot_date, a.location_id, a.occasion_id, a.service_id, a.style_id,
  (select i.id from public.portfolio_items i
    where i.id = a.cover_item_id and i.moderation_status = 'approved') as cover_item_id,
  a.sort
from public.albums a
join public.public_creators pc on pc.id = a.creator_id
where exists (
  select 1 from public.portfolio_items i
  where i.album_id = a.id and i.moderation_status = 'approved'
);

-- ---------------------------------------------------------------------------------------------
-- Taxonomy with the visibility rule: a category or place with fewer approved creators than the
-- threshold (app_settings.visibility_threshold, default 3) stays hidden so visitors never see an empty page.
-- ---------------------------------------------------------------------------------------------
create view public.public_categories with (security_barrier = true) as
select c.id, c.parent_id, c.slug, c.name, c.sort, n.creator_count
from public.categories c
cross join lateral (
  select count(distinct cc.creator_id)::integer as creator_count
  from public.creator_categories cc
  join public.public_creators pc on pc.id = cc.creator_id
  where cc.category_id = c.id
) n
where c.visible
  and n.creator_count >= public.visibility_threshold();

-- A place counts the creators who serve it or any place inside it (Raigad counts Alibag's creators).
create view public.public_locations with (security_barrier = true) as
with recursive tree (root_id, id) as (
  select l.id, l.id from public.locations l
  union all
  select t.root_id, l.id from tree t join public.locations l on l.parent_id = t.id
),
counts as (
  select t.root_id as location_id, count(distinct ca.creator_id)::integer as creator_count
  from tree t
  join public.creator_areas ca on ca.location_id = t.id
  join public.public_creators pc on pc.id = ca.creator_id
  group by t.root_id
)
select l.id, l.parent_id, l.type, l.slug, l.name, l.sort, coalesce(c.creator_count, 0) as creator_count
from public.locations l
left join counts c on c.location_id = l.id
where l.visible
  and coalesce(c.creator_count, 0) >= public.visibility_threshold();

-- ---------------------------------------------------------------------------------------------
-- The creator's inbox. A creator sees the enquiries addressed to them, with the event details and the
-- customer's first name. Full name, phone, WhatsApp and email appear only after the creator accepts
-- (contact_unlocked_at). They see "sent to N creators", never who the others are or what they quoted.
-- ---------------------------------------------------------------------------------------------
create view public.creator_inbox with (security_barrier = true) as
select
  r.id                  as recipient_id,
  r.enquiry_id,
  r.creator_id,
  r.status,
  r.sent_at,
  r.viewed_at,
  r.responded_at,
  r.expires_at,
  r.contact_unlocked_at,
  e.reference,
  e.first_name,
  e.service_id,
  e.occasion_id,
  e.event_date,
  e.event_location_id,
  e.event_location_text,
  e.style_id,
  e.budget_band_id,
  e.budget_min_minor,
  e.budget_max_minor,
  e.currency,
  e.answers,
  e.created_at          as enquiry_created_at,
  (select count(*)::integer from public.enquiry_recipients x where x.enquiry_id = e.id) as sent_to_count,
  case when r.contact_unlocked_at is not null then e.full_name     end as full_name,
  case when r.contact_unlocked_at is not null then e.phone_e164    end as phone_e164,
  case when r.contact_unlocked_at is not null then e.whatsapp_e164 end as whatsapp_e164,
  case when r.contact_unlocked_at is not null then e.email         end as email
from public.enquiry_recipients r
join public.enquiries e on e.id = r.enquiry_id
join public.creators c on c.id = r.creator_id
where c.user_id = (select auth.uid());

-- ---------------------------------------------------------------------------------------------
-- Rights
-- ---------------------------------------------------------------------------------------------
grant select on
  public.public_creators, public.public_creator_categories, public.public_creator_services,
  public.public_packages, public.public_creator_areas, public.public_availability_weekly,
  public.public_availability_blocks, public.public_portfolio_items, public.public_albums,
  public.public_categories, public.public_locations
  to anon, authenticated;

-- Signed-in creators only; the view itself shows each person nothing but their own inbox.
grant select on public.creator_inbox to authenticated;
