-- pgTAP: the creator workspace additions. Public details are shown on the public view, private ones never,
-- and the portfolio storage buckets are set up with the right privacy. Run with: pnpm db:test
begin;
select plan(6);

select has_column('public', 'public_creators', 'public_details', 'the public view shows the public details');
select hasnt_column('public', 'public_creators', 'private_details', 'the public view never shows the private details');
select is(
  (select public from storage.buckets where id = 'portfolio-originals'),
  false,
  'the originals bucket is private'
);
select is(
  (select public from storage.buckets where id = 'portfolio-public'),
  true,
  'the website copies bucket is public'
);
select is(
  (select allowed_mime_types from storage.buckets where id = 'portfolio-public'),
  array['image/webp'],
  'the public bucket only holds WebP images'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and qual ilike '%portfolio-originals%'),
  0,
  'no rule opens the originals bucket to the web roles'
);

select finish();
rollback;
