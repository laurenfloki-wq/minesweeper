-- Applied AFTER migrations in the shadow database: mirrors Supabase's default
-- table grants so RLS (not missing GRANTs) is what the tests exercise.
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage on all sequences in schema public to anon, authenticated, service_role;
