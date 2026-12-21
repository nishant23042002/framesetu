-- FLAGGED DEMO DATA. Development and staging only. Never indexed, never in production.
--
--   * It refuses to run when app_settings.environment is "production" (and the database refuses
--     is_demo rows in production anyway: see the demo guard triggers).
--   * Every row is flagged is_demo = true. "pnpm db:purge-demo" removes all of it.
--   * No photographs: demo creators have no portfolio images (neutral placeholder tiles come with the
--     pages that need them). No prices, no reviews, no biographies, no invented facts.
--
-- Demo sign-in accounts (phone numbers that cannot belong to a real person: they start 0000, which no
-- real Indian mobile number does). In development the code appears on the developer page /dev/outbox.
--
--   +91 00000 00001   demo customer
--   +91 00000 00002   demo admin (admin, moderator and verifier)
--   +91 00000 00101   demo creator 01 (photography, verified)  ... up to ...
--   +91 00000 00112   demo creator 12
--
-- 3 demo creators per category, all approved; some "verified" so both badges can be seen.

do $$
declare
  v_ids uuid[];
  i integer;
  v_uid uuid;
  v_phone text;
  v_creator_id uuid;
  v_cat text;
  v_svc text;
  v_area text;
  v_type public.creator_type;
  v_verified boolean;
  v_name text;
  v_n integer;
  -- creator number, category, type, area, verified, services
  v_creators constant jsonb := '[
    {"n": 1,  "cat": "photography",           "type": "individual",    "area": "alibag",  "verified": true,  "services": ["wedding-photography", "candid-photography"]},
    {"n": 2,  "cat": "photography",           "type": "studio",        "area": "panvel",  "verified": false, "services": ["portrait-and-fashion", "event-photography"]},
    {"n": 3,  "cat": "photography",           "type": "individual",    "area": "pen",     "verified": false, "services": ["pre-wedding-photography", "maternity-and-baby"]},
    {"n": 4,  "cat": "films-and-videography", "type": "studio",        "area": "alibag",  "verified": true,  "services": ["wedding-cinematic-films", "pre-wedding-films"]},
    {"n": 5,  "cat": "films-and-videography", "type": "individual",    "area": "karjat",  "verified": false, "services": ["event-videography", "drone-videography"]},
    {"n": 6,  "cat": "films-and-videography", "type": "studio",        "area": "panvel",  "verified": false, "services": ["commercial-films", "reels-and-social-media"]},
    {"n": 7,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "alibag",  "verified": true,  "services": ["bridal-makeup", "hd-makeup"]},
    {"n": 8,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "pen",     "verified": false, "services": ["engagement-makeup", "party-makeup"]},
    {"n": 9,  "cat": "beauty-and-makeup",     "type": "individual",    "area": "panvel",  "verified": false, "services": ["airbrush-makeup", "saree-draping", "hairstyling"]},
    {"n": 10, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "alibag",  "verified": true,  "services": ["skin-care", "hair-treatments"]},
    {"n": 11, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "karjat",  "verified": false, "services": ["nail-art", "spa-services"]},
    {"n": 12, "cat": "salon-and-beauty",      "type": "salon_parlour", "area": "panvel",  "verified": false, "services": ["skin-care", "nail-art"]}
  ]';
  v_c jsonb;
begin
  if public.app_env() = 'production' then
    raise exception 'Refusing to load demo data: app_settings.environment is production';
  end if;

  -- Sign-in accounts. Fixed ids so the seed can run again without duplicates.
  for i in 1..14 loop
    v_n := case when i <= 2 then i else 100 + (i - 2) end;
    v_uid := ('de000000-0000-4000-8000-' || lpad(v_n::text, 12, '0'))::uuid;
    v_phone := '9100000' || lpad(v_n::text, 5, '0');   -- digits only, as Supabase Auth stores them
    v_name := case v_n when 1 then 'Demo customer' when 2 then 'Demo admin' else 'Sample creator ' || lpad((v_n - 100)::text, 2, '0') end;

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
      verified_at, verified_method, languages, rights_declared_at, rights_text_version,
      is_demo, approved_at
    ) values (
      v_creator_id, v_uid, v_type,
      'Sample creator ' || lpad(v_n::text, 2, '0'),
      'sample-creator-' || lpad(v_n::text, 2, '0'),
      'Demo data',
      'This is demo data for development and staging. It is not a real creator and it is removed before launch.',
      'en', 'approved',
      case when v_verified then 'verified'::public.verification_level else 'listed'::public.verification_level end,
      case when v_verified then now() end,
      case when v_verified then 'demo data, not a real check' end,
      '{}', now(), 'demo',
      true, now()
    ) on conflict (id) do nothing;

    insert into public.creator_categories (creator_id, category_id)
    select v_creator_id, id from public.categories where slug = v_cat
    on conflict do nothing;

    for v_svc in select jsonb_array_elements_text(v_c -> 'services') loop
      insert into public.creator_services (creator_id, service_id)
      select v_creator_id, id from public.services where slug = v_svc
      on conflict do nothing;
    end loop;

    insert into public.creator_areas (creator_id, location_id, is_primary)
    select v_creator_id, id, true from public.locations where slug = v_area
    on conflict do nothing;
  end loop;
end
$$;
