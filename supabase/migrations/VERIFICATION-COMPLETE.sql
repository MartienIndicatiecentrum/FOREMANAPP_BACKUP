-- ========================================
-- FINAL VERIFICATION: Timesheet Status Constraint Fix
-- ========================================

-- 1. Check the current constraint definition
SELECT
    'Constraint Definition' as check_type,
    conname as constraint_name,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conname = 'timesheets_status_check'
AND connamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'voorman');

-- 2. Check that the view update trigger exists
SELECT
    'View Update Trigger' as check_type,
    tgname as trigger_name,
    pg_get_triggerdef(oid) as definition
FROM pg_trigger
WHERE tgname = 'update_timesheets_trigger';

-- 3. Check current timesheet statuses in use
SELECT
    'Current Status Values' as check_type,
    status,
    COUNT(*) as count
FROM voorman.timesheets
GROUP BY status
ORDER BY count DESC;

-- 4. Verify permissions on public.timesheets view
SELECT
    'View Permissions' as check_type,
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
AND table_name = 'timesheets'
AND privilege_type IN ('SELECT', 'UPDATE');
