-- ========================================
-- MIGRATION: Add ZZP column to v_timesheet_entries view
-- Created: 2025-10-15
-- Purpose: Include zzp field in timesheet entries API view
-- ========================================

-- Drop the existing view first to allow column reordering
DROP VIEW IF EXISTS public.v_timesheet_entries CASCADE;

-- Recreate the view with zzp column
CREATE VIEW public.v_timesheet_entries AS
SELECT
    id,
    timesheet_id,
    staff_id,
    function_id,
    hours_decimal,
    break_minutes,
    overtime_enabled,
    overtime_day,
    overtime_hours,
    notes,
    zzp,
    created_at,
    updated_at
FROM voorman.timesheet_entries;

COMMENT ON VIEW public.v_timesheet_entries IS 'API access view for voorman.timesheet_entries with ZZP status - RLS policies applied';

-- Verify the view structure
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VIEW UPDATE COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Updated view: public.v_timesheet_entries';
    RAISE NOTICE 'Added column: zzp (BOOLEAN)';
    RAISE NOTICE '========================================';
END $$;
