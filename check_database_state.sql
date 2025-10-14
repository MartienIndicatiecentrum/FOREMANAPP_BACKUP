-- ========================================
-- Database State Diagnostic Query
-- Run this in Supabase Dashboard SQL Editor
-- ========================================

-- 1. Check which schemas exist
SELECT schema_name, 'Schema exists' as status
FROM information_schema.schemata
WHERE schema_name IN ('public', 'voorman', 'kantoor');

-- 2. Check which timesheet tables exist and where
SELECT
    table_schema,
    table_name,
    'Table exists' as status
FROM information_schema.tables
WHERE table_name IN ('timesheets', 'timesheet_entries', 'machine_usage')
ORDER BY table_schema, table_name;

-- 3. Check data counts in each location
SELECT 'public.timesheets' as location, COUNT(*) as count FROM public.timesheets
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='timesheets')
UNION ALL
SELECT 'voorman.timesheets', COUNT(*) FROM voorman.timesheets
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets');

-- 4. Check RLS status
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname IN ('public', 'voorman', 'kantoor')
  AND tablename LIKE '%timesheet%'
ORDER BY schemaname, tablename;

-- 5. Check if user has access (test query)
-- Replace with your actual user's staff_id
SELECT
    'Can query voorman.timesheets' as test,
    COUNT(*) as timesheet_count
FROM voorman.timesheets
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets');
