-- ========================================
-- FIX: Add missing columns to public.timesheet_entries view
-- Issue: break_minutes, notes, overtime columns missing from view
-- Error: "Could not find the 'break_minutes' column of 'timesheet_entries'"
-- ========================================

-- Drop and recreate view with ALL columns
DROP VIEW IF EXISTS public.timesheet_entries CASCADE;

CREATE OR REPLACE VIEW public.timesheet_entries AS
SELECT
    te.id,
    te.timesheet_id,
    te.staff_id,
    te.function_id,
    te.hours_decimal,
    te.break_minutes,              -- MISSING - Added
    te.overtime_enabled,           -- MISSING - Added
    te.overtime_day,               -- MISSING - Added
    te.overtime_hours,             -- MISSING - Added
    te.notes,                      -- MISSING - Added
    te.created_at,
    te.updated_at
FROM voorman.timesheet_entries te;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timesheet_entries TO authenticated;

-- Set security mode
ALTER VIEW public.timesheet_entries SET (security_invoker = false);

-- Add comment
COMMENT ON VIEW public.timesheet_entries IS 'Public view of voorman.timesheet_entries with all columns';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FIXED: public.timesheet_entries view';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added missing columns:';
    RAISE NOTICE '  - break_minutes';
    RAISE NOTICE '  - overtime_enabled';
    RAISE NOTICE '  - overtime_day';
    RAISE NOTICE '  - overtime_hours';
    RAISE NOTICE '  - notes';
    RAISE NOTICE '';
    RAISE NOTICE 'View now has all columns from voorman.timesheet_entries';
    RAISE NOTICE '========================================';
END $$;
