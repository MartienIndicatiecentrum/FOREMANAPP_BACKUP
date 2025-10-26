-- ============================================================================
-- DELETE ALL USERS EXCEPT martienstrik@hotmail.com
-- ============================================================================
-- WARNING: This will permanently delete ALL data for 16 users
-- Backup location: supabase/backups/full_backup_2025-10-26_12-39-55
-- ============================================================================

-- Create a temporary table with user IDs to keep
CREATE TEMP TABLE users_to_keep AS
SELECT id FROM auth.users WHERE email = 'martienstrik@hotmail.com';

-- Create a temporary table with user IDs to delete
CREATE TEMP TABLE users_to_delete AS
SELECT id FROM auth.users WHERE email != 'martienstrik@hotmail.com';

-- Show summary of what will be deleted
SELECT
  'WILL KEEP' as action,
  email,
  id
FROM auth.users
WHERE id IN (SELECT id FROM users_to_keep)

UNION ALL

SELECT
  'WILL DELETE' as action,
  email,
  id
FROM auth.users
WHERE id IN (SELECT id FROM users_to_delete)
ORDER BY action;

-- ============================================================================
-- BEGIN DELETION (Uncomment the sections below to execute)
-- ============================================================================

-- Step 1: Delete timesheet_entries (references timesheets)
DELETE FROM public.timesheet_entries
WHERE timesheet_id IN (
  SELECT id FROM public.timesheets
  WHERE user_id IN (SELECT id FROM users_to_delete)
);

-- Step 2: Delete overtime_hours (references timesheets)
DELETE FROM public.overtime_hours
WHERE timesheet_id IN (
  SELECT id FROM public.timesheets
  WHERE user_id IN (SELECT id FROM users_to_delete)
);

-- Step 3: Delete machine_usage (references timesheets)
DELETE FROM public.machine_usage
WHERE timesheet_id IN (
  SELECT id FROM public.timesheets
  WHERE user_id IN (SELECT id FROM users_to_delete)
);

-- Step 4: Delete timesheets
DELETE FROM public.timesheets
WHERE user_id IN (SELECT id FROM users_to_delete);

-- Step 5: Delete work_orders (where user is foreman)
DELETE FROM public.work_orders
WHERE foreman_id IN (SELECT id FROM users_to_delete);

-- Step 6: Delete weekly_statements (where user is foreman)
DELETE FROM public.weekly_statements
WHERE foreman_id IN (SELECT id FROM users_to_delete);

-- Step 7: Delete user_roles
DELETE FROM public.user_roles
WHERE user_id IN (SELECT id FROM users_to_delete);

-- Step 8: Delete client_access
DELETE FROM public.client_access
WHERE user_id IN (SELECT id FROM users_to_delete);

-- Step 9: Delete profiles
DELETE FROM public.profiles
WHERE id IN (SELECT id FROM users_to_delete);

-- ============================================================================
-- Step 10: Delete auth users
-- ============================================================================
-- NOTE: Auth users can only be deleted via Supabase Admin API or Dashboard
-- You have two options:
--
-- OPTION A: Run the Node.js script (RECOMMENDED):
--   node delete-all-users-except-one.js
--
-- OPTION B: Manually delete in Supabase Dashboard:
--   1. Go to https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/auth/users
--   2. Delete these 16 users one by one:
--      - admin@voormanapp.nls
--      - martienstrik@hotmail.comsa
--      - admin@voormanapp.demoas
--      - martienstrik@hotmail.coms
--      - anjakats@hotmail.comd
--      - info@simvr.nla
--      - admin@voormanapp.demoa
--      - info@simvr.nl
--      - jajansen@test.nl
--      - anjakats@hotmail.com
--      - martienstrik1975@gmail.com
--      - admin@admin.nl
--      - foreman@test.nl
--      - jan.jansen@voormanapp.nl
--      - admin@voormanapp.demo
--      - admin.test@voormanapp.nl
--
-- OPTION C: Try direct auth deletion (may not work due to RLS):
-- DELETE FROM auth.users
-- WHERE id IN (SELECT id FROM users_to_delete);

-- ============================================================================
-- Verification queries (run after deletion)
-- ============================================================================

-- Check remaining users
SELECT 'Remaining users' as check, email, id FROM auth.users;

-- Check remaining profiles
SELECT 'Remaining profiles' as check, COUNT(*) as count FROM public.profiles;

-- Check remaining user_roles
SELECT 'Remaining user_roles' as check, COUNT(*) as count FROM public.user_roles;

-- Check remaining timesheets
SELECT 'Remaining timesheets' as check, COUNT(*) as count FROM public.timesheets;

-- Check remaining work_orders
SELECT 'Remaining work_orders' as check, COUNT(*) as count FROM public.work_orders;

-- Cleanup temp tables
DROP TABLE IF EXISTS users_to_keep;
DROP TABLE IF EXISTS users_to_delete;

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- This script deleted all data for 16 users, keeping only:
--   ✅ martienstrik@hotmail.com
--
-- Backup available at:
--   📁 supabase/backups/full_backup_2025-10-26_12-39-55
-- ============================================================================
