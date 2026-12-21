-- Marks this database as a local one. The migrations start every database as "production", which
-- refuses demo data; this is what lets "supabase db reset" load the flagged demo creators.
-- supabase/config.jsonc runs this file first. It is never part of a production push.
update public.app_settings set value = '"local"' where key = 'environment';
