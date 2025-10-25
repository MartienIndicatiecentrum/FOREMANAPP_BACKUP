-- ========================================
-- MIGRATION: Fix existing ZZP status in timesheet entries
-- Created: 2025-10-16
-- Purpose: Update all existing timesheet entries with correct ZZP status from staff table
-- ========================================

-- Update all timesheet entries with ZZP status from staff table
-- This corrects historical data where ZZP status was not properly saved
UPDATE voorman.timesheet_entries te
SET zzp = (s.zzp = 'true')
FROM public.staff s
WHERE te.staff_id = s.id;

-- Verify the update
DO $$
DECLARE
    total_entries INTEGER;
    zzp_entries INTEGER;
    updated_entries INTEGER;
BEGIN
    -- Count total entries
    SELECT COUNT(*) INTO total_entries FROM voorman.timesheet_entries;

    -- Count ZZP entries
    SELECT COUNT(*) INTO zzp_entries FROM voorman.timesheet_entries WHERE zzp = true;

    -- Count entries that should be ZZP based on staff table
    SELECT COUNT(*) INTO updated_entries
    FROM voorman.timesheet_entries te
    JOIN public.staff s ON te.staff_id = s.id
    WHERE s.zzp = 'true';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP DATA CORRECTION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total timesheet entries: %', total_entries;
    RAISE NOTICE 'Entries marked as ZZP: %', zzp_entries;
    RAISE NOTICE 'Staff members with ZZP status: %', updated_entries;
    RAISE NOTICE '========================================';
END $$;
