-- Real taxonomy, part 2: 14 styles (controlled vocabulary) and which category each applies to.
-- 8 for photography and films (shared), 6 for beauty. Salon services have no style list yet.

insert into public.styles (slug, name, sort) values
  ('cinematic',        jsonb_build_object('en', 'Cinematic'),         1),
  ('traditional',      jsonb_build_object('en', 'Traditional'),       2),
  ('candid',           jsonb_build_object('en', 'Candid'),            3),
  ('editorial',        jsonb_build_object('en', 'Editorial'),         4),
  ('minimal',          jsonb_build_object('en', 'Minimal'),           5),
  ('luxury',           jsonb_build_object('en', 'Luxury'),            6),
  ('creative',         jsonb_build_object('en', 'Creative'),          7),
  ('natural',          jsonb_build_object('en', 'Natural'),           8),
  ('natural-makeup',   jsonb_build_object('en', 'Natural Makeup'),    9),
  ('glam-makeup',      jsonb_build_object('en', 'Glam Makeup'),      10),
  ('hd-bridal',        jsonb_build_object('en', 'HD Bridal'),        11),
  ('airbrush',         jsonb_build_object('en', 'Airbrush'),         12),
  ('traditional-bridal', jsonb_build_object('en', 'Traditional Bridal'), 13),
  ('minimal-bridal',   jsonb_build_object('en', 'Minimal Bridal'),   14)
on conflict (slug) do nothing;

insert into public.category_styles (category_id, style_id)
select c.id, s.id
from public.categories c
join public.styles s on (
     (c.slug in ('photography', 'films-and-videography')
       and s.slug in ('cinematic', 'traditional', 'candid', 'editorial', 'minimal', 'luxury', 'creative', 'natural'))
  or (c.slug = 'beauty-and-makeup'
       and s.slug in ('natural-makeup', 'glam-makeup', 'hd-bridal', 'airbrush', 'traditional-bridal', 'minimal-bridal'))
)
on conflict do nothing;
