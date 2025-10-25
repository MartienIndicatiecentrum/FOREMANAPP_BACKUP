-- ========================================
-- FIX: Add missing 'notes' column to public.machine_usage view
-- Issue: Table has notes column but view doesn't, causing "column machine_usage_2.notes does not exist" error
-- Error: "Fout bij laden column machine_usage_2 notes does not exist"
-- ========================================

-- Drop and recreate view with notes column included
DROP VIEW IF EXISTS public.machine_usage CASCADE;

CREATE OR REPLACE VIEW public.machine_usage AS
SELECT
    mu.id,
    mu.timesheet_id,
    mu.timesheet_entry_id,
    mu.machine_id,
    mu.qty_hours,
    mu.qty_days,
    mu.notes,                  -- ADDED: Missing notes column
    mu.confirmed,
    mu.created_at,
    mu.updated_at
FROM voorman.machine_usage mu;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.machine_usage TO authenticated;

-- Set security mode
ALTER VIEW public.machine_usage SET (security_invoker = false);

-- Add comment
COMMENT ON VIEW public.machine_usage IS 'Public view of voorman.machine_usage with all columns including notes, timesheet_entry_id and confirmed';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FIXED: public.machine_usage view';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added missing notes column to view';
    RAISE NOTICE '';
    RAISE NOTICE 'View now has all columns from voorman.machine_usage:';
    RAISE NOTICE '  - id';
    RAISE NOTICE '  - timesheet_id';
    RAISE NOTICE '  - timesheet_entry_id';
    RAISE NOTICE '  - machine_id';
    RAISE NOTICE '  - qty_hours';
    RAISE NOTICE '  - qty_days';
    RAISE NOTICE '  - notes (ADDED)';
    RAISE NOTICE '  - confirmed';
    RAISE NOTICE '  - created_at';
    RAISE NOTICE '  - updated_at';
    RAISE NOTICE '========================================';
END $$;
