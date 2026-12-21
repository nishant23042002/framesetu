-- Real taxonomy, part 6: budget bands, as FLAGGED DRAFTS only.
-- The client has not confirmed any price ranges. These bands exist so the enquiry form and the filter
-- can be built and tried. is_draft = true hides them from visitors in production (a security rule),
-- and they are listed in PLACEHOLDERS.md. Amounts are in paise (rupees x 100). Replace them from the
-- admin panel (M5a) once the client confirms real ranges, then set is_draft = false.
--
-- Settings (visibility threshold N = 3 and the rest) are created by the migrations, not here.

insert into public.budget_bands (category_id, min_minor, max_minor, label, sort, is_draft)
select c.id, v.min_minor, v.max_minor, jsonb_build_object('en', v.label), v.sort, true
from public.categories c
cross join (values
  (0::bigint,         2500000::bigint,  'Under ₹25,000',        1),
  (2500000::bigint,   7500000::bigint,  '₹25,000 to ₹75,000',   2),
  (7500000::bigint,   15000000::bigint, '₹75,000 to ₹1,50,000', 3),
  (15000000::bigint,  null::bigint,     'Above ₹1,50,000',      4)
) as v (min_minor, max_minor, label, sort)
where c.slug in ('photography', 'films-and-videography')
  and not exists (select 1 from public.budget_bands b where b.category_id = c.id);

insert into public.budget_bands (category_id, min_minor, max_minor, label, sort, is_draft)
select c.id, v.min_minor, v.max_minor, jsonb_build_object('en', v.label), v.sort, true
from public.categories c
cross join (values
  (0::bigint,         500000::bigint,   'Under ₹5,000',         1),
  (500000::bigint,    1500000::bigint,  '₹5,000 to ₹15,000',    2),
  (1500000::bigint,   3000000::bigint,  '₹15,000 to ₹30,000',   3),
  (3000000::bigint,   null::bigint,     'Above ₹30,000',        4)
) as v (min_minor, max_minor, label, sort)
where c.slug in ('beauty-and-makeup', 'salon-and-beauty')
  and not exists (select 1 from public.budget_bands b where b.category_id = c.id);
