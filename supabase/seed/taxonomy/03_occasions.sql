-- Real taxonomy, part 3: the occasion starter list (prompt section 3). Local names (Marathi, Hindi)
-- are confirmed with the client later. Words such as "sakharpuda" are search synonyms (05_synonyms.sql), not display names.

insert into public.occasions (slug, name, sort) values
  ('wedding',                     jsonb_build_object('en', 'Wedding'),                         1),
  ('engagement',                  jsonb_build_object('en', 'Engagement'),                      2),
  ('haldi',                       jsonb_build_object('en', 'Haldi'),                           3),
  ('mehendi',                     jsonb_build_object('en', 'Mehendi'),                         4),
  ('sangeet',                     jsonb_build_object('en', 'Sangeet'),                         5),
  ('reception',                   jsonb_build_object('en', 'Reception'),                       6),
  ('pre-wedding-shoot',           jsonb_build_object('en', 'Pre-wedding shoot'),               7),
  ('maternity-and-baby-shower',   jsonb_build_object('en', 'Maternity and baby shower'),       8),
  ('newborn',                     jsonb_build_object('en', 'Newborn'),                         9),
  ('birthday',                    jsonb_build_object('en', 'Birthday'),                       10),
  ('anniversary',                 jsonb_build_object('en', 'Anniversary'),                    11),
  ('corporate-event',             jsonb_build_object('en', 'Corporate event'),                12),
  ('product-or-brand-shoot',      jsonb_build_object('en', 'Product or brand shoot'),         13),
  ('fashion-or-portfolio-shoot',  jsonb_build_object('en', 'Fashion or portfolio shoot'),     14),
  ('festival-and-community-event', jsonb_build_object('en', 'Festival and community event'),  15)
on conflict (slug) do nothing;
