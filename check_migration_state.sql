-- Check current migration state

-- Check what schemas exist
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name IN ('public', 'voorman', 'kantoor')
ORDER BY schema_name;

-- Check tables in voorman schema
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'voorman'
ORDER BY table_name;

-- Check tables in kantoor schema
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'kantoor'
ORDER BY table_name;

-- Check record counts
SELECT 'public.timesheets' as location, COUNT(*) as count FROM public.timesheets WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='timesheets')
UNION ALL
SELECT 'voorman.timesheets', COUNT(*) FROM voorman.timesheets WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets')
UNION ALL
SELECT 'public.rate_cards', COUNT(*) FROM public.rate_cards WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='rate_cards')
UNION ALL
SELECT 'kantoor.rate_cards', COUNT(*) FROM kantoor.rate_cards WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards');
