-- FLAGGED DEMO DATA. Development and staging only. Never indexed, never in production.
--
--   * It refuses to run when app_settings.environment is "production" (and the database refuses
--     is_demo rows in production anyway: see the demo guard triggers).
--   * Every row is flagged is_demo = true. "pnpm db:purge-demo" removes all of it.
--   * Placeholder creators: made-up businesses with realistic names, towns, services, experience and starting
--     prices, shaped like the answers real creators gave (see docs/CREATOR-STUDIO-READINESS.md). They are not real
--     people or businesses, and each says so in its profile text. No photographs, no reviews.
--   * Safe to run again: it updates the placeholder rows in place.
--
-- Demo sign-in accounts (phone numbers that cannot belong to a real person: they start 0000, which no
-- real Indian mobile number does). In development the code appears on the developer page /dev/outbox.
--
--   +91 00000 00001   demo customer
--   +91 00000 00002   demo admin (admin, moderator and verifier)
--   +91 00000 00101   demo creator 01 (photography, verified)  ... up to ...
--   +91 00000 00112   demo creator 12
--
-- 3 placeholder creators per category, all approved; some "verified" so both badges can be seen.

do $$
declare
  v_ids uuid[];
  i integer;
  v_uid uuid;
  v_phone text;
  v_creator_id uuid;
  v_cat text;
  v_area text;
  v_type public.creator_type;
  v_verified boolean;
  v_name text;
  v_n integer;
  -- creator number, category, type, area, verified, services
  v_creators constant jsonb := '[
    {"n": 1,  "cat": "photography",           "type": "individual",    "area": "alibag",  "verified": true,  "name": "Sahyadri Frames",          "owner": "Vijay Patil",     "tag": "Candid weddings and baby showers",              "exp": 5, "langs": ["mr", "hi"],       "area2": "roha",     "services": [["wedding-photography", 30000], ["candid-photography", 15000]]},
    {"n": 2,  "cat": "photography",           "type": "studio",        "area": "panvel",  "verified": false, "name": "Konkan Lens Studio",       "owner": "Rohan Deshmukh",  "tag": "Portraits, fashion and events",                 "exp": 8, "langs": ["mr", "hi", "en"], "area2": "kharghar", "services": [["portrait-and-fashion", 12000], ["event-photography", 8000]]},
    {"n": 3,  "cat": "photography",           "type": "individual",    "area": "pen",     "verified": false, "name": "Pen Pixel Stories",        "owner": "Aarti Joshi",     "tag": "Pre-wedding and maternity stories",             "exp": 3, "langs": ["mr", "hi"],       "area2": "alibag",   "services": [["pre-wedding-photography", 18000], ["maternity-and-baby", 9000]]},
    {"n": 4,  "cat": "films-and-videography", "type": "studio",        "area": "alibag",  "verified": true,  "name": "Alibag Cine Co.",          "owner": "Sameer Kadam",    "tag": "Cinematic wedding films",                        "exp": 6, "langs": ["mr", "en"],       "area2": "murud",    "services": [["wedding-cinematic-films", 45000], ["pre-wedding-films", 25000]]},
    {"n": 5,  "cat": "films-and-videography", "type": "individual",    "area": "karjat",  "verified": false, "name": "Karjat Reels and Films",   "owner": "Prathamesh More", "tag": "Event videos, drone shots and reels",           "exp": 3, "langs": ["mr", "hi"],       "area2": "khopoli",  "services": [["event-videography", 15000], ["drone-videography", 6000]]},
    {"n": 6,  "cat": "films-and-videography", "type": "studio",        "area": "panvel",  "verified": false, "name": "Panvel Motion Works",      "owner": "Nikhil Sawant",   "tag": "Brand films and social media videos",           "exp": 7, "langs": ["hi", "en"],       "area2": "kharghar", "services": [["commercial-films", 40000], ["reels-and-social-media", 10000]]},
    {"n": 7,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "alibag",  "verified": true,  "name": "Glow by Ananya",           "owner": "Ananya Gharat",   "tag": "Bridal and HD makeup",                           "exp": 5, "langs": ["mr", "hi"],       "area2": "murud",    "services": [["bridal-makeup", 15000], ["hd-makeup", 6000]]},
    {"n": 8,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "pen",     "verified": false, "name": "Riya Makeovers",           "owner": "Riya Thakur",     "tag": "Engagement and party looks",                     "exp": 4, "langs": ["mr", "hi"],       "area2": "alibag",   "services": [["engagement-makeup", 7000], ["party-makeup", 3000]]},
    {"n": 9,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "panvel",  "verified": false, "name": "Kavya Airbrush Studio",    "owner": "Kavya Naik",      "tag": "Airbrush, hairstyling and saree draping",       "exp": 6, "langs": ["mr", "hi", "en"], "area2": "kharghar", "services": [["airbrush-makeup", 20000], ["saree-draping", 1500], ["hairstyling", 2500]]},
    {"n": 10, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "alibag",  "verified": true,  "name": "Sahyadri Salon and Spa",   "owner": "Meena Patil",     "tag": "Skin care and hair treatments",                  "exp": 9, "langs": ["mr", "hi"],       "area2": null,       "services": [["skin-care", 800], ["hair-treatments", 1200]]},
    {"n": 11, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "karjat",  "verified": false, "name": "Karjat Nail and Spa Lounge", "owner": "Pooja Jadhav",  "tag": "Nail art and spa services",                      "exp": 4, "langs": ["mr", "hi"],       "area2": null,       "services": [["nail-art", 600], ["spa-services", 1500]]},
    {"n": 12, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "panvel",  "verified": false, "name": "Panvel Glow Parlour",      "owner": "Sneha Kulkarni",  "tag": "Skin care and nail art",                         "exp": 6, "langs": ["mr", "hi", "en"], "area2": null,       "services": [["skin-care", 700], ["nail-art", 500]]}
  ]';
  v_c jsonb;
  v_svc_item jsonb;
  v_slug text;
begin
  if public.app_env() = 'production' then
    raise exception 'Refusing to load demo data: app_settings.environment is production';
  end if;

  -- Sign-in accounts. Fixed ids so the seed can run again without duplicates.
  for i in 1..14 loop
    v_n := case when i <= 2 then i else 100 + (i - 2) end;
    v_uid := ('de000000-0000-4000-8000-' || lpad(v_n::text, 12, '0'))::uuid;
    v_phone := '9100000' || lpad(v_n::text, 5, '0');   -- digits only, as Supabase Auth stores them
    v_name := case v_n when 1 then 'Demo customer' when 2 then 'Demo admin'
                else (v_creators -> (v_n - 101) ->> 'owner') end;

    insert into auth.users (
      instance_id, id, aud, role, phone, phone_confirmed_at, email, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      v_phone, now(),
      case when v_n = 2 then 'demo-admin@framesetu.example' end,
      case when v_n = 2 then now() end,
      '{"provider": "phone", "providers": ["phone"]}',
      jsonb_build_object('full_name', v_name),
      now(), now(),
      '', '', '', '', '', '', '', ''
    ) on conflict (id) do nothing;

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_phone,
      jsonb_build_object('sub', v_uid::text, 'phone', v_phone, 'phone_verified', true),
      'phone', now(), now(), now()
    ) on conflict (provider_id, provider) do nothing;

    update public.profiles set full_name = v_name, is_demo = true where id = v_uid;
  end loop;

  -- The demo admin holds every staff role (as the one or two real admins will at launch).
  insert into public.user_roles (user_id, role)
  select 'de000000-0000-4000-8000-000000000002'::uuid, r
  from unnest(array['moderator', 'verifier', 'admin']::public.app_role[]) as r
  on conflict do nothing;

  -- 12 demo creators, 3 per category.
  for v_c in select * from jsonb_array_elements(v_creators) loop
    v_n := (v_c ->> 'n')::integer;
    v_uid := ('de000000-0000-4000-8000-' || lpad((100 + v_n)::text, 12, '0'))::uuid;
    v_creator_id := ('de000000-0000-4000-9000-' || lpad(v_n::text, 12, '0'))::uuid;
    v_cat := v_c ->> 'cat';
    v_area := v_c ->> 'area';
    v_type := (v_c ->> 'type')::public.creator_type;
    v_verified := (v_c ->> 'verified')::boolean;

    insert into public.creators (
      id, user_id, type, business_name, slug, tagline, about, lang, status, verification_level,
      verified_at, verified_method, languages, experience_years, rights_declared_at, rights_text_version,
      is_demo, approved_at
    ) values (
      v_creator_id, v_uid, v_type,
      v_c ->> 'name',
      trim(both '-' from regexp_replace(lower(v_c ->> 'name'), '[^a-z0-9]+', '-', 'g')),
      v_c ->> 'tag',
      'Placeholder profile for design review. This is not a real business and it is removed before launch.',
      'en', 'approved',
      case when v_verified then 'verified'::public.verification_level else 'listed'::public.verification_level end,
      case when v_verified then now() end,
      case when v_verified then 'placeholder data, not a real check' end,
      (select coalesce(array_agg(x), '{}') from jsonb_array_elements_text(v_c -> 'langs') x),
      (v_c ->> 'exp')::smallint, now(), 'demo',
      true, now()
    ) on conflict (id) do update set
      business_name = excluded.business_name,
      slug = excluded.slug,
      tagline = excluded.tagline,
      about = excluded.about,
      languages = excluded.languages,
      experience_years = excluded.experience_years,
      type = excluded.type;

    insert into public.creator_categories (creator_id, category_id)
    select v_creator_id, id from public.categories where slug = v_cat
    on conflict do nothing;

    for v_svc_item in select * from jsonb_array_elements(v_c -> 'services') loop
      insert into public.creator_services (creator_id, service_id, from_price_minor)
      select v_creator_id, id, ((v_svc_item ->> 1)::bigint) * 100
        from public.services where slug = (v_svc_item ->> 0)
      on conflict (creator_id, service_id) do update set from_price_minor = excluded.from_price_minor;
    end loop;

    insert into public.creator_areas (creator_id, location_id, is_primary)
    select v_creator_id, id, true from public.locations where slug = v_area
    on conflict do nothing;
    if v_c ->> 'area2' is not null then
      insert into public.creator_areas (creator_id, location_id, is_primary)
      select v_creator_id, id, false from public.locations where slug = (v_c ->> 'area2')
      on conflict do nothing;
    end if;
  end loop;
end
$$;
