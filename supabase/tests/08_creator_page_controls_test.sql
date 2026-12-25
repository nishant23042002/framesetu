-- pgTAP: what a creator decides about their own page. A paused page leaves the website (and comes back), the
-- order and cover travel with the public view, a cover must be the creator's own approved photo, and nobody can
-- change another creator's page. Run with: pnpm db:test
begin;
select plan(9);

insert into auth.users (instance_id, id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
                        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-000000000081', 'authenticated', 'authenticated',
   '910000098001', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Page owner"}', now(), now(), '', '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-4000-8000-000000000082', 'authenticated', 'authenticated',
   '910000098002', now(), '{"provider":"phone","providers":["phone"]}', '{"full_name":"Someone else"}', now(), now(), '', '', '', '', '', '', '', '');

-- Demo creators are public without a payment outside production, which keeps this test about the page only.
insert into public.creators (id, user_id, type, business_name, slug, status, approved_at, is_demo)
values
  ('c0000000-0000-4000-8000-000000000081', 'b0000000-0000-4000-8000-000000000081', 'individual', 'Page Test Studio', 'page-test-studio', 'approved', now(), true),
  ('c0000000-0000-4000-8000-000000000082', 'b0000000-0000-4000-8000-000000000082', 'individual', 'Neighbour Test Studio', 'neighbour-test-studio', 'approved', now(), true);

insert into public.portfolio_items (id, creator_id, kind, original_path, alt_text, moderation_status)
values
  ('e0000000-0000-4000-8000-000000000081', 'c0000000-0000-4000-8000-000000000081', 'image', 'x/approved.jpg', 'Approved photo', 'approved'),
  ('e0000000-0000-4000-8000-000000000082', 'c0000000-0000-4000-8000-000000000081', 'image', 'x/waiting.jpg', 'Waiting photo', 'pending'),
  ('e0000000-0000-4000-8000-000000000083', 'c0000000-0000-4000-8000-000000000082', 'image', 'x/theirs.jpg', 'Their photo', 'approved');

select has_column('public', 'public_creators', 'page_layout', 'the public view carries the page order');
select has_column('public', 'public_creators', 'cover_item_id', 'the public view carries the chosen cover');
select hasnt_column('public', 'public_creators', 'paused_at', 'the public view does not show who is paused');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000081","role":"authenticated"}', true);

select lives_ok(
  $$update public.creators set page_layout = '{"order":["portfolio","about"],"hidden":["gear"]}', cover_item_id = 'e0000000-0000-4000-8000-000000000081', paused_at = now()
     where id = 'c0000000-0000-4000-8000-000000000081'$$,
  'a creator sets their own page order, cover and pause'
);
select throws_ok(
  $$update public.creators set cover_item_id = 'e0000000-0000-4000-8000-000000000082' where id = 'c0000000-0000-4000-8000-000000000081'$$,
  '23514', null, 'a photo still waiting for the team cannot be the cover'
);
select throws_ok(
  $$update public.creators set cover_item_id = 'e0000000-0000-4000-8000-000000000083' where id = 'c0000000-0000-4000-8000-000000000081'$$,
  '23514', null, 'another creator''s photo cannot be the cover'
);

update public.creators set paused_at = now() where id = 'c0000000-0000-4000-8000-000000000082';
reset role;
select is(
  (select paused_at is null from public.creators where id = 'c0000000-0000-4000-8000-000000000082'),
  true,
  'a creator cannot pause another creator''s page'
);
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000081'),
  0,
  'a paused page is not on the website'
);
update public.creators set paused_at = null where id = 'c0000000-0000-4000-8000-000000000081';
select is(
  (select count(*)::int from public.public_creators where id = 'c0000000-0000-4000-8000-000000000081'),
  1,
  'switching it back on brings the page back'
);

select * from finish();
rollback;
