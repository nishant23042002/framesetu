-- Real taxonomy, part 1: 4 categories and 25 services (docs/BLUEPRINT.md section 7, item 6).
-- Safe for every environment. Starter lists: the client confirms them (app_settings
-- taxonomy.confirmed_by_client stays false until then). Names are English now; Marathi and Hindi
-- names are added later with the client.
--
-- Clean-up of the client's draft list:
--   * "Hairstyling" and "Hair Styling" were the same service: one "Hairstyling" under Beauty and Makeup.
--   * "Professional Makeup Artists" and "Beauty Parlours" are creator types, not services.
--   * "Home Beauty Services" is a delivery mode (home visit), not a service.
--   * HD Makeup and Airbrush Makeup stay as services and also exist as styles.
-- 8 photography + 6 films + 7 beauty and makeup + 4 salon and beauty = 25.

insert into public.categories (slug, name, sort) values
  ('photography',            jsonb_build_object('en', 'Photography'),             1),
  ('films-and-videography',  jsonb_build_object('en', 'Films and Videography'),   2),
  ('beauty-and-makeup',      jsonb_build_object('en', 'Beauty and Makeup'),       3),
  ('salon-and-beauty',       jsonb_build_object('en', 'Salon and Beauty Services'), 4)
on conflict (slug) do nothing;

insert into public.services (category_id, slug, name, sort)
select c.id, v.slug, jsonb_build_object('en', v.name), v.sort
from (values
  ('photography', 'wedding-photography',            'Wedding',              1),
  ('photography', 'pre-wedding-photography',        'Pre-Wedding',          2),
  ('photography', 'candid-photography',             'Candid',               3),
  ('photography', 'traditional-photography',        'Traditional',          4),
  ('photography', 'portrait-and-fashion',           'Portrait and Fashion', 5),
  ('photography', 'product-photography',            'Product',              6),
  ('photography', 'maternity-and-baby',             'Maternity and Baby',   7),
  ('photography', 'event-photography',              'Event',                8),

  ('films-and-videography', 'wedding-cinematic-films', 'Wedding Cinematic Films',    1),
  ('films-and-videography', 'pre-wedding-films',       'Pre-Wedding Films',          2),
  ('films-and-videography', 'event-videography',       'Event Videography',          3),
  ('films-and-videography', 'commercial-films',        'Commercial Films',           4),
  ('films-and-videography', 'drone-videography',       'Drone Videography',          5),
  ('films-and-videography', 'reels-and-social-media',  'Reels and Social Media Videos', 6),

  ('beauty-and-makeup', 'bridal-makeup',        'Bridal Makeup',      1),
  ('beauty-and-makeup', 'engagement-makeup',    'Engagement Makeup',  2),
  ('beauty-and-makeup', 'party-makeup',         'Party Makeup',       3),
  ('beauty-and-makeup', 'hd-makeup',            'HD Makeup',          4),
  ('beauty-and-makeup', 'airbrush-makeup',      'Airbrush Makeup',    5),
  ('beauty-and-makeup', 'hairstyling',          'Hairstyling',        6),
  ('beauty-and-makeup', 'saree-draping',        'Saree Draping',      7),

  ('salon-and-beauty', 'skin-care',        'Skin Care',       1),
  ('salon-and-beauty', 'hair-treatments',  'Hair Treatments', 2),
  ('salon-and-beauty', 'nail-art',         'Nail Art',        3),
  ('salon-and-beauty', 'spa-services',     'Spa Services',    4)
) as v (category_slug, slug, name, sort)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;
