-- Real taxonomy, part 5: starter search synonyms ("mehndi" finds Mehendi, "sakharpuda" finds Engagement).
-- Terms are lower case. These are common spellings and short names only; the client and the first
-- real searches add more. Nothing here invents a fact about a creator.

insert into public.synonyms (term, entity_type, entity_id)
select v.term, v.entity_type,
  case v.entity_type
    when 'category' then (select id from public.categories where slug = v.slug)
    when 'service'  then (select id from public.services   where slug = v.slug)
    when 'style'    then (select id from public.styles     where slug = v.slug)
    when 'occasion' then (select id from public.occasions  where slug = v.slug)
    when 'location' then (select id from public.locations  where slug = v.slug)
  end
from (values
  -- occasions
  ('mehndi',          'occasion', 'mehendi'),
  ('mehandi',         'occasion', 'mehendi'),
  ('sakharpuda',      'occasion', 'engagement'),
  ('sagai',           'occasion', 'engagement'),
  ('ring ceremony',   'occasion', 'engagement'),
  ('dohale jevan',    'occasion', 'maternity-and-baby-shower'),
  ('baby shower',     'occasion', 'maternity-and-baby-shower'),
  ('godh bharai',     'occasion', 'maternity-and-baby-shower'),
  ('prewedding',      'occasion', 'pre-wedding-shoot'),
  ('pre wedding',     'occasion', 'pre-wedding-shoot'),
  -- services
  ('prewedding',      'service',  'pre-wedding-photography'),
  ('pre wedding',     'service',  'pre-wedding-photography'),
  ('bridal',          'service',  'bridal-makeup'),
  ('bride makeup',    'service',  'bridal-makeup'),
  ('hair do',         'service',  'hairstyling'),
  ('hairdo',          'service',  'hairstyling'),
  ('hair styling',    'service',  'hairstyling'),
  ('sari draping',    'service',  'saree-draping'),
  ('hd',              'service',  'hd-makeup'),
  ('nails',           'service',  'nail-art'),
  ('spa',             'service',  'spa-services'),
  ('reels',           'service',  'reels-and-social-media'),
  ('drone',           'service',  'drone-videography'),
  -- categories
  ('photographer',    'category', 'photography'),
  ('photos',          'category', 'photography'),
  ('videographer',    'category', 'films-and-videography'),
  ('films',           'category', 'films-and-videography'),
  ('video',           'category', 'films-and-videography'),
  ('makeup',          'category', 'beauty-and-makeup'),
  ('makeup artist',   'category', 'beauty-and-makeup'),
  ('beauty parlour',  'category', 'salon-and-beauty'),
  ('parlour',         'category', 'salon-and-beauty'),
  ('salon',           'category', 'salon-and-beauty'),
  -- styles
  ('hd bridal makeup','style',    'hd-bridal'),
  ('glam',            'style',    'glam-makeup'),
  ('airbrush makeup', 'style',    'airbrush'),
  -- places
  ('alibaug',         'location', 'alibag'),
  ('bombay',          'location', 'mumbai'),
  ('poona',           'location', 'pune')
) as v (term, entity_type, slug)
on conflict do nothing;
