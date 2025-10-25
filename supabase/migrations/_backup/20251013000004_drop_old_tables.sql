-- ========================================
-- MIGRATION: Drop Old Public Tables (Cleanup)
-- Created: 2025-10-13
-- Purpose: Remove old tables after successful schema migration
-- Status: STEP 5/7 - Cleanup
-- ========================================

-- ⚠️  WARNING: This migration drops tables!
-- ⚠️  Only run after:
-- 1. All data is verified in new schemas
-- 2. Frontend is updated to use new schemas
-- 3. All tests pass
-- 4. You have a backup!

-- ========================================
-- VERIFICATION BEFORE DROP
-- ========================================

DO $$
DECLARE
    timesheets_public INTEGER;
    timesheets_voorman INTEGER;
    entries_public INTEGER;
    entries_voorman INTEGER;
    machine_public INTEGER;
    machine_voorman INTEGER;
    overtime_public INTEGER;
    overtime_voorman INTEGER;
    foreman_loc_public INTEGER;
    foreman_loc_voorman INTEGER;
    foreman_worker_public INTEGER;
    foreman_worker_voorman INTEGER;
    rate_cards_public INTEGER;
    rate_cards_kantoor INTEGER;
    saved_emails_public INTEGER;
    saved_emails_kantoor INTEGER;
BEGIN
    -- Count records in old and new schemas
    SELECT COUNT(*) INTO timesheets_public FROM public.timesheets;
    SELECT COUNT(*) INTO timesheets_voorman FROM voorman.timesheets;

    SELECT COUNT(*) INTO entries_public FROM public.timesheet_entries;
    SELECT COUNT(*) INTO entries_voorman FROM voorman.timesheet_entries;

    SELECT COUNT(*) INTO machine_public FROM public.machine_usage;
    SELECT COUNT(*) INTO machine_voorman FROM voorman.machine_usage;

    SELECT COUNT(*) INTO overtime_public FROM public.overtime_hours;
    SELECT COUNT(*) INTO overtime_voorman FROM voorman.overtime_hours;

    SELECT COUNT(*) INTO foreman_loc_public FROM public.foreman_locations;
    SELECT COUNT(*) INTO foreman_loc_voorman FROM voorman.foreman_locations;

    SELECT COUNT(*) INTO foreman_worker_public FROM public.foreman_workers;
    SELECT COUNT(*) INTO foreman_worker_voorman FROM voorman.foreman_workers;

    SELECT COUNT(*) INTO rate_cards_public FROM public.rate_cards;
    SELECT COUNT(*) INTO rate_cards_kantoor FROM kantoor.rate_cards;

    SELECT COUNT(*) INTO saved_emails_public FROM public.saved_emails;
    SELECT COUNT(*) INTO saved_emails_kantoor FROM kantoor.saved_emails;

    -- Verify all counts match
    IF timesheets_public != timesheets_voorman THEN
        RAISE EXCEPTION 'Timesheets count mismatch! public=%, voorman=%', timesheets_public, timesheets_voorman;
    END IF;

    IF entries_public != entries_voorman THEN
        RAISE EXCEPTION 'Entries count mismatch! public=%, voorman=%', entries_public, entries_voorman;
    END IF;

    IF machine_public != machine_voorman THEN
        RAISE EXCEPTION 'Machine usage count mismatch! public=%, voorman=%', machine_public, machine_voorman;
    END IF;

    IF overtime_public != overtime_voorman THEN
        RAISE EXCEPTION 'Overtime count mismatch! public=%, voorman=%', overtime_public, overtime_voorman;
    END IF;

    IF foreman_loc_public != foreman_loc_voorman THEN
        RAISE EXCEPTION 'Foreman locations count mismatch! public=%, voorman=%', foreman_loc_public, foreman_loc_voorman;
    END IF;

    IF foreman_worker_public != foreman_worker_voorman THEN
        RAISE EXCEPTION 'Foreman workers count mismatch! public=%, voorman=%', foreman_worker_public, foreman_worker_voorman;
    END IF;

    IF rate_cards_public != rate_cards_kantoor THEN
        RAISE EXCEPTION 'Rate cards count mismatch! public=%, kantoor=%', rate_cards_public, rate_cards_kantoor;
    END IF;

    IF saved_emails_public != saved_emails_kantoor THEN
        RAISE EXCEPTION 'Saved emails count mismatch! public=%, kantoor=%', saved_emails_public, saved_emails_kantoor;
    END IF;

    RAISE NOTICE 'PRE-DROP VERIFICATION PASSED ✓';
    RAISE NOTICE '  All record counts match between old and new schemas';
    RAISE NOTICE '  Safe to proceed with table drops';
END $$;

-- ========================================
-- DROP OLD VIEWS
-- ========================================

-- Drop backwards compatibility views
DROP VIEW IF EXISTS public.v_timesheets CASCADE;

RAISE NOTICE 'Dropped temporary views';

-- ========================================
-- DROP OLD TABLES (VOORMAN)
-- ========================================

-- Drop in reverse order of dependencies
DROP TABLE IF EXISTS public.overtime_hours CASCADE;
DROP TABLE IF EXISTS public.machine_usage CASCADE;
DROP TABLE IF EXISTS public.timesheet_entries CASCADE;
DROP TABLE IF EXISTS public.timesheets CASCADE;
DROP TABLE IF EXISTS public.foreman_workers CASCADE;
DROP TABLE IF EXISTS public.foreman_locations CASCADE;

RAISE NOTICE 'Dropped old voorman tables from public schema';

-- ========================================
-- DROP OLD TABLES (KANTOOR)
-- ========================================

DROP TABLE IF EXISTS public.saved_emails CASCADE;
DROP TABLE IF EXISTS public.rate_cards CASCADE;

RAISE NOTICE 'Dropped old kantoor tables from public schema';

-- ========================================
-- POST-DROP VERIFICATION
-- ========================================

DO $$
DECLARE
    remaining_voorman_tables INTEGER;
    remaining_kantoor_tables INTEGER;
BEGIN
    -- Check for any remaining old tables
    SELECT COUNT(*) INTO remaining_voorman_tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('timesheets', 'timesheet_entries', 'machine_usage', 'overtime_hours', 'foreman_locations', 'foreman_workers');

    SELECT COUNT(*) INTO remaining_kantoor_tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('rate_cards', 'saved_emails');

    IF remaining_voorman_tables > 0 THEN
        RAISE WARNING 'Found % remaining voorman tables in public schema', remaining_voorman_tables;
    END IF;

    IF remaining_kantoor_tables > 0 THEN
        RAISE WARNING 'Found % remaining kantoor tables in public schema', remaining_kantoor_tables;
    END IF;

    IF remaining_voorman_tables = 0 AND remaining_kantoor_tables = 0 THEN
        RAISE NOTICE 'SUCCESS: All old tables dropped successfully';
        RAISE NOTICE '  - Old voorman tables: removed ✓';
        RAISE NOTICE '  - Old kantoor tables: removed ✓';
        RAISE NOTICE '  - Migration cleanup complete ✓';
    END IF;
END $$;

-- ========================================
-- FINAL SCHEMA SUMMARY
-- ========================================

DO $$
DECLARE
    public_tables TEXT[];
    voorman_tables TEXT[];
    kantoor_tables TEXT[];
BEGIN
    -- List remaining tables per schema
    SELECT array_agg(table_name ORDER BY table_name)
    INTO public_tables
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE';

    SELECT array_agg(table_name ORDER BY table_name)
    INTO voorman_tables
    FROM information_schema.tables
    WHERE table_schema = 'voorman'
    AND table_type = 'BASE TABLE';

    SELECT array_agg(table_name ORDER BY table_name)
    INTO kantoor_tables
    FROM information_schema.tables
    WHERE table_schema = 'kantoor'
    AND table_type = 'BASE TABLE';

    RAISE NOTICE '================================================';
    RAISE NOTICE 'FINAL SCHEMA STRUCTURE:';
    RAISE NOTICE '================================================';
    RAISE NOTICE '';
    RAISE NOTICE 'PUBLIC SCHEMA (Master Data):';
    RAISE NOTICE '  - %', public_tables;
    RAISE NOTICE '';
    RAISE NOTICE 'VOORMAN SCHEMA (Foreman Data):';
    RAISE NOTICE '  - %', voorman_tables;
    RAISE NOTICE '';
    RAISE NOTICE 'KANTOOR SCHEMA (Office Data):';
    RAISE NOTICE '  - %', kantoor_tables;
    RAISE NOTICE '';
    RAISE NOTICE '================================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE: Step 5/7
-- ========================================
-- ⚠️  CRITICAL: Update frontend code before deploying!
-- ⚠️  Frontend must use new schema prefixes (voorman., kantoor.)
-- Next steps:
--   1. Update frontend code (see FRONTEND-MIGRATION-GUIDE.md)
--   2. Regenerate types (supabase gen types typescript)
--   3. Test thoroughly in development
--   4. Deploy to production
-- ========================================
