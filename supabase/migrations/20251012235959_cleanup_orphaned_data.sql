-- ========================================
-- PRE-MIGRATION: Cleanup Orphaned Data
-- ========================================
-- This migration cleans up orphaned records before the schema migration
-- to prevent foreign key constraint violations

-- Find and report orphaned timesheets
DO $$
DECLARE
    orphaned_count INTEGER := 0;
BEGIN
    -- Count orphaned timesheets
    SELECT COUNT(*) INTO orphaned_count
    FROM public.timesheets t
    WHERE NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id)
       OR NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id);

    IF orphaned_count > 0 THEN
        RAISE NOTICE 'Found % orphaned timesheet records', orphaned_count;
        RAISE NOTICE 'These will be archived to a backup table before deletion';
    END IF;
END $$;

-- Create backup table for orphaned records
CREATE TABLE IF NOT EXISTS public.timesheets_orphaned_backup (
    LIKE public.timesheets INCLUDING ALL,
    archived_at TIMESTAMPTZ DEFAULT NOW(),
    reason TEXT
);

-- Archive orphaned timesheets (invalid foreman_id)
INSERT INTO public.timesheets_orphaned_backup
SELECT t.*, NOW(), 'Invalid foreman_id - not in staff table'
FROM public.timesheets t
WHERE NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id)
ON CONFLICT DO NOTHING;

-- Archive orphaned timesheets (invalid location_id)
INSERT INTO public.timesheets_orphaned_backup
SELECT t.*, NOW(), 'Invalid location_id - not in locations table'
FROM public.timesheets t
WHERE NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id)
ON CONFLICT DO NOTHING;

-- Delete orphaned timesheets with invalid foreman_id
DELETE FROM public.timesheets
WHERE NOT EXISTS (SELECT 1 FROM public.staff WHERE id = foreman_id);

-- Delete orphaned timesheets with invalid location_id
DELETE FROM public.timesheets
WHERE NOT EXISTS (SELECT 1 FROM public.locations WHERE id = location_id);

-- Report cleanup results
DO $$
DECLARE
    backup_count INTEGER := 0;
    remaining_count INTEGER := 0;
BEGIN
    SELECT COUNT(*) INTO backup_count FROM public.timesheets_orphaned_backup;
    SELECT COUNT(*) INTO remaining_count FROM public.timesheets;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'DATA CLEANUP COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Orphaned records archived: %', backup_count;
    RAISE NOTICE 'Valid timesheets remaining: %', remaining_count;
    RAISE NOTICE 'Backup table: public.timesheets_orphaned_backup';
    RAISE NOTICE '========================================';
END $$;
