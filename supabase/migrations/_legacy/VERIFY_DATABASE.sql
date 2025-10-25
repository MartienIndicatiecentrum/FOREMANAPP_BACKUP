-- ========================================
-- VERIFICATION QUERIES FOR DATABASE MIGRATION
-- Run these in Supabase Dashboard SQL Editor
-- ========================================

-- 1. Check schemas exist
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name IN ('public', 'voorman', 'kantoor')
ORDER BY schema_name;

-- 2. Check voorman tables
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'voorman'
ORDER BY table_name;

-- 3. Check kantoor tables
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'kantoor'
ORDER BY table_name;

-- 4. Check data counts in voorman schema
SELECT
    'voorman.timesheets' as table_name,
    COUNT(*) as record_count
FROM voorman.timesheets
UNION ALL
SELECT 'voorman.timesheet_entries', COUNT(*) FROM voorman.timesheet_entries
UNION ALL
SELECT 'voorman.machine_usage', COUNT(*) FROM voorman.machine_usage
UNION ALL
SELECT 'voorman.overtime_hours', COUNT(*) FROM voorman.overtime_hours
UNION ALL
SELECT 'voorman.foreman_locations', COUNT(*) FROM voorman.foreman_locations
UNION ALL
SELECT 'voorman.foreman_workers', COUNT(*) FROM voorman.foreman_workers;

-- 5. Check data counts in kantoor schema
SELECT
    'kantoor.rate_cards' as table_name,
    COUNT(*) as record_count
FROM kantoor.rate_cards
UNION ALL
SELECT 'kantoor.saved_emails', COUNT(*) FROM kantoor.saved_emails
UNION ALL
SELECT 'kantoor.weekly_statements', COUNT(*) FROM kantoor.weekly_statements
UNION ALL
SELECT 'kantoor.zzp_invoices', COUNT(*) FROM kantoor.zzp_invoices
UNION ALL
SELECT 'kantoor.weekly_statement_lines', COUNT(*) FROM kantoor.weekly_statement_lines;

-- 6. Check RLS is enabled
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname IN ('voorman', 'kantoor')
ORDER BY schemaname, tablename;

-- 7. Check policies exist
SELECT
    schemaname,
    tablename,
    COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname IN ('voorman', 'kantoor')
GROUP BY schemaname, tablename
ORDER BY schemaname, tablename;

-- 8. Check helper functions exist
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'kantoor'
AND routine_name IN ('calculate_btw', 'generate_invoice_number')
ORDER BY routine_name;

-- 9. Check triggers exist
SELECT
    trigger_schema,
    trigger_name,
    event_object_table
FROM information_schema.triggers
WHERE trigger_schema IN ('voorman', 'kantoor')
AND trigger_name LIKE '%btw%'
ORDER BY trigger_schema, event_object_table;

-- ========================================
-- EXPECTED RESULTS:
-- ========================================
-- 1. Schemas: kantoor, public, voorman (3 rows)
-- 2. Voorman tables: 6 tables
-- 3. Kantoor tables: 5 tables
-- 4. Voorman data counts: Match migration output
-- 5. Kantoor data counts: 0 for most (new tables)
-- 6. RLS enabled: TRUE for all voorman & kantoor tables
-- 7. Policies: 24 for voorman, 20 for kantoor
-- 8. Functions: calculate_btw, generate_invoice_number
-- 9. Triggers: calculate_statement_btw_trigger, calculate_invoice_btw_trigger
-- ========================================
