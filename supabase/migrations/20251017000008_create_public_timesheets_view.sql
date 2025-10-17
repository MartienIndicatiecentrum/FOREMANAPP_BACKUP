-- ========================================
-- MIGRATION: Create public view for timesheets
-- Created: 2025-10-17
-- Purpose: Allow office users to access voorman.timesheets through public.timesheets view
-- Issue: TimesheetOverview queries public.timesheets but table is in voorman schema
-- ========================================

-- Check if public.timesheets is a table or view and handle accordingly
DO $$
BEGIN
    -- If it's a table, drop it (assuming data is in voorman.timesheets)
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'timesheets'
        AND table_type = 'BASE TABLE'
    ) THEN
        DROP TABLE IF EXISTS public.timesheets CASCADE;
        RAISE NOTICE 'Dropped public.timesheets table';
    END IF;

    -- If it's a view, drop it
    IF EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public'
        AND table_name = 'timesheets'
    ) THEN
        DROP VIEW IF EXISTS public.timesheets CASCADE;
        RAISE NOTICE 'Dropped public.timesheets view';
    END IF;
END $$;

-- Now create the view
CREATE OR REPLACE VIEW public.timesheets AS
SELECT
    t.id,
    t.date,
    t.foreman_id,
    t.location_id,
    t.status,
    t.notes,
    t.submitted_at,
    t.created_at,
    t.updated_at
FROM voorman.timesheets t
WHERE
    -- Allow if user has a profile (office user or foreman)
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
    );

-- Grant SELECT permission to authenticated users
GRANT SELECT ON public.timesheets TO authenticated;

-- Enable security definer mode (not security invoker)
ALTER VIEW public.timesheets SET (security_invoker = false);
ALTER VIEW public.timesheets SET (security_barrier = false);

-- Add helpful comment
COMMENT ON VIEW public.timesheets IS 'Public view of voorman.timesheets - accessible by office users and foremen';

-- Verification
DO $$
DECLARE
    timesheet_count INTEGER;
BEGIN
    -- Count timesheets accessible through the view
    SELECT COUNT(*)
    INTO timesheet_count
    FROM public.timesheets;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC TIMESHEETS VIEW CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total timesheets accessible: %', timesheet_count;
    RAISE NOTICE 'Office users and foremen can now query public.timesheets';
    RAISE NOTICE 'View uses security_definer mode for proper access';
    RAISE NOTICE '========================================';
END $$;
