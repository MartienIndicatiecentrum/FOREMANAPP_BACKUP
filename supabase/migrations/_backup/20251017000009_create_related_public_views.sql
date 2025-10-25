-- ========================================
-- MIGRATION: Create public views for voorman timesheet tables
-- Created: 2025-10-17
-- Purpose: Create public views for voorman.timesheet_entries and voorman.machine_usage
-- Issue: TimesheetOverview needs to join these voorman tables through public schema
-- ========================================

-- Helper function to drop table or view
CREATE OR REPLACE FUNCTION drop_table_or_view(schema_name TEXT, object_name TEXT)
RETURNS VOID AS $$
BEGIN
    -- Drop table if exists
    EXECUTE format('DROP TABLE IF EXISTS %I.%I CASCADE', schema_name, object_name);
    -- Drop view if exists
    EXECUTE format('DROP VIEW IF EXISTS %I.%I CASCADE', schema_name, object_name);
END;
$$ LANGUAGE plpgsql;

-- 1. Timesheet Entries View
SELECT drop_table_or_view('public', 'timesheet_entries');

CREATE OR REPLACE VIEW public.timesheet_entries AS
SELECT
    te.id,
    te.timesheet_id,
    te.staff_id,
    te.function_id,
    te.hours_decimal,
    te.created_at,
    te.updated_at
FROM voorman.timesheet_entries te;

GRANT SELECT ON public.timesheet_entries TO authenticated;
ALTER VIEW public.timesheet_entries SET (security_invoker = false);
COMMENT ON VIEW public.timesheet_entries IS 'Public view of voorman.timesheet_entries';

-- 2. Machine Usage View
SELECT drop_table_or_view('public', 'machine_usage');

CREATE OR REPLACE VIEW public.machine_usage AS
SELECT
    mu.id,
    mu.timesheet_id,
    mu.machine_id,
    mu.qty_hours,
    mu.qty_days,
    mu.created_at,
    mu.updated_at
FROM voorman.machine_usage mu;

GRANT SELECT ON public.machine_usage TO authenticated;
ALTER VIEW public.machine_usage SET (security_invoker = false);
COMMENT ON VIEW public.machine_usage IS 'Public view of voorman.machine_usage';

-- NOTE: staff, functions, machines, and locations are already in public schema, so no view needed

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VOORMAN TIMESHEET VIEWS CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Created views:';
    RAISE NOTICE '  - public.timesheet_entries (from voorman.timesheet_entries)';
    RAISE NOTICE '  - public.machine_usage (from voorman.machine_usage)';
    RAISE NOTICE '';
    RAISE NOTICE 'All views use security_definer mode';
    RAISE NOTICE 'TimesheetOverview queries should now work!';
    RAISE NOTICE '========================================';
END $$;
