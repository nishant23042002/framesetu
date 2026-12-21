-- Real taxonomy, part 4: the Maharashtra starter seed (prompt section 3). Every row is editable by an
-- admin and the client verifies it. No boundary is asserted: the tree is only "where we list people".
-- Raigad towns hang under Raigad; the nearby cities hang under Maharashtra.

insert into public.locations (parent_id, type, slug, name, sort) values
  (null, 'country', 'india', jsonb_build_object('en', 'India'), 1)
on conflict (slug) do nothing;

insert into public.locations (parent_id, type, slug, name, sort)
select p.id, 'state', 'maharashtra', jsonb_build_object('en', 'Maharashtra'), 1
from public.locations p where p.slug = 'india'
on conflict (slug) do nothing;

insert into public.locations (parent_id, type, slug, name, sort)
select p.id, 'region', 'raigad', jsonb_build_object('en', 'Raigad'), 1
from public.locations p where p.slug = 'maharashtra'
on conflict (slug) do nothing;

-- Raigad towns
insert into public.locations (parent_id, type, slug, name, sort)
select p.id, 'city', v.slug, jsonb_build_object('en', v.name), v.sort
from (values
  ('alibag',     'Alibag',     1),
  ('panvel',     'Panvel',     2),
  ('kharghar',   'Kharghar',   3),
  ('pen',        'Pen',        4),
  ('karjat',     'Karjat',     5),
  ('khopoli',    'Khopoli',    6),
  ('roha',       'Roha',       7),
  ('mahad',      'Mahad',      8),
  ('murud',      'Murud',      9),
  ('uran',       'Uran',      10),
  ('mangaon',    'Mangaon',   11),
  ('shrivardhan','Shrivardhan',12),
  ('matheran',   'Matheran',  13)
) as v (slug, name, sort)
cross join public.locations p
where p.slug = 'raigad'
on conflict (slug) do nothing;

-- Nearby
insert into public.locations (parent_id, type, slug, name, sort)
select p.id, 'city', v.slug, jsonb_build_object('en', v.name), v.sort
from (values
  ('mumbai',       'Mumbai',       2),
  ('navi-mumbai',  'Navi Mumbai',  3),
  ('thane',        'Thane',        4),
  ('palghar',      'Palghar',      5),
  ('pune',         'Pune',         6),
  ('satara',       'Satara',       7),
  ('ratnagiri',    'Ratnagiri',    8)
) as v (slug, name, sort)
cross join public.locations p
where p.slug = 'maharashtra'
on conflict (slug) do nothing;
