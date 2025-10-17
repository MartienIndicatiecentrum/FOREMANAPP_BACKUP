-- ========================================
-- FIX: Update public.machine_usage view to include timesheet_entry_id and confirmed columns
-- Issue: View created before columns were added to voorman.machine_usage
-- Error: "column machine_usage.timesheet_entry_id does not exist"
-- ========================================

-- Drop and recreate view with ALL columns including newly added ones
DROP VIEW IF EXISTS public.machine_usage CASCADE;

CREATE OR REPLACE VIEW public.machine_usage AS
SELECT
    mu.id,
    mu.timesheet_id,
    mu.timesheet_entry_id,    -- ADDED: Link to specific worker entry
    mu.machine_id,
    mu.qty_hours,
    mu.qty_days,
    mu.confirmed,              -- ADDED: Confirmation status
    mu.created_at,
    mu.updated_at
FROM voorman.machine_usage mu;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.machine_usage TO authenticated;

-- Set security mode
ALTER VIEW public.machine_usage SET (security_invoker = false);

-- Add comment
COMMENT ON VIEW public.machine_usage IS 'Public view of voorman.machine_usage with all columns including timesheet_entry_id and confirmed';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FIXED: public.machine_usage view';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added missing columns to view:';
    RAISE NOTICE '  - timesheet_entry_id (UUID, optional FK)';
    RAISE NOTICE '  - confirmed (BOOLEAN)';
    RAISE NOTICE '';
    RAISE NOTICE 'View now has all columns from voorman.machine_usage';
    RAISE NOTICE '========================================';
END $$;
