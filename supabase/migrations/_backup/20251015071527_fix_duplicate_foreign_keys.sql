-- ========================================
-- MIGRATION: Fix Duplicate Foreign Keys
-- Created: 2025-10-15
-- Purpose: Remove duplicate foreign key constraints that cause Supabase query errors
-- Description:
--   Multiple foreign keys exist for the same relationship, causing
--   "more than one relationship was found" errors in Supabase queries.
--   This migration removes redundant constraints while keeping standard naming conventions.
-- ========================================

-- ========================================
-- 1. FIX TIMESHEET_ENTRIES -> TIMESHEETS RELATIONSHIP
-- ========================================

-- Drop the redundant short-name foreign key
ALTER TABLE public.timesheet_entries
DROP CONSTRAINT IF EXISTS te_timesheet_fk;

-- Ensure the standard-named constraint exists (it should already exist)
-- This is the one we want to keep: timesheet_entries_timesheet_id_fkey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'timesheet_entries_timesheet_id_fkey'
    ) THEN
        ALTER TABLE public.timesheet_entries
        ADD CONSTRAINT timesheet_entries_timesheet_id_fkey
        FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id)
        ON DELETE CASCADE;
    END IF;
END $$;

-- ========================================
-- 2. FIX MACHINE_USAGE -> TIMESHEETS RELATIONSHIP
-- ========================================

-- Drop the redundant short-name foreign key
ALTER TABLE public.machine_usage
DROP CONSTRAINT IF EXISTS mu_timesheet_fk;

-- Ensure the standard-named constraint exists (it should already exist)
-- This is the one we want to keep: machine_usage_timesheet_id_fkey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'machine_usage_timesheet_id_fkey'
    ) THEN
        ALTER TABLE public.machine_usage
        ADD CONSTRAINT machine_usage_timesheet_id_fkey
        FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id)
        ON DELETE CASCADE;
    END IF;
END $$;

-- ========================================
-- 3. FIX TIMESHEETS -> FOREMAN (STAFF) RELATIONSHIP
-- ========================================

-- Check if there are duplicate foreign keys for foreman_id
-- Drop the redundant one if it exists
ALTER TABLE public.timesheets
DROP CONSTRAINT IF EXISTS timesheets_foreman_fk;

-- Ensure the standard-named constraint exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'timesheets_foreman_id_fkey'
    ) THEN
        ALTER TABLE public.timesheets
        ADD CONSTRAINT timesheets_foreman_id_fkey
        FOREIGN KEY (foreman_id) REFERENCES public.staff(id)
        ON DELETE RESTRICT;
    END IF;
END $$;

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
DECLARE
    duplicate_count INTEGER;
BEGIN
    -- Check for any remaining duplicate foreign keys
    SELECT COUNT(*) INTO duplicate_count
    FROM (
        SELECT conrelid::regclass AS table_name,
               conname AS constraint_name,
               pg_get_constraintdef(oid) AS definition,
               COUNT(*) OVER (PARTITION BY conrelid, pg_get_constraintdef(oid)) as dup_count
        FROM pg_constraint
        WHERE contype = 'f'
          AND connamespace = 'public'::regnamespace
    ) duplicates
    WHERE dup_count > 1;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'DUPLICATE FOREIGN KEYS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Removed duplicate constraints:';
    RAISE NOTICE '  - te_timesheet_fk';
    RAISE NOTICE '  - mu_timesheet_fk';
    RAISE NOTICE '  - timesheets_foreman_fk';
    RAISE NOTICE '';
    RAISE NOTICE 'Remaining duplicate constraints: %', duplicate_count;
    RAISE NOTICE '========================================';
END $$;
