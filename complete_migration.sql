-- ========================================
-- COMPLETE DATA MIGRATION TO VOORMAN SCHEMA
-- Purpose: Migrate remaining timesheets from public to voorman schema
-- Date: 2025-10-13
-- Status: Fix for partially completed migration
-- ========================================

-- Current State:
--   public.timesheets: 17 records (all valid)
--   voorman.timesheets: 5 records
--   Missing: 12 records need to be migrated

-- ========================================
-- STEP 1: VERIFY VOORMAN SCHEMA EXISTS
-- ========================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'voorman') THEN
        RAISE EXCEPTION 'voorman schema does not exist. Run schema creation migration first.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'timesheets') THEN
        RAISE EXCEPTION 'voorman.timesheets table does not exist. Run table creation migration first.';
    END IF;

    RAISE NOTICE 'Schema and tables verified ✓';
END $$;

-- ========================================
-- STEP 2: MIGRATE MISSING TIMESHEETS
-- ========================================

-- Copy timesheets that don't exist in voorman yet
INSERT INTO voorman.timesheets (
    id, date, foreman_id, location_id,
    notes, status, submitted_at,
    created_at, updated_at
)
SELECT
    t.id,
    t.date,
    t.foreman_id,
    t.location_id,
    t.notes,
    t.status,
    t.submitted_at,
    t.created_at,
    t.updated_at
FROM public.timesheets t
WHERE t.id NOT IN (SELECT id FROM voorman.timesheets)
  AND EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id)
  AND EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id)
ON CONFLICT (id) DO NOTHING;

-- Report migration result
DO $$
DECLARE
    public_count INTEGER;
    voorman_count INTEGER;
    migrated_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO public_count FROM public.timesheets;
    SELECT COUNT(*) INTO voorman_count FROM voorman.timesheets;
    migrated_count := voorman_count - 5; -- 5 was the previous count

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'TIMESHEETS MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Public timesheets: %', public_count;
    RAISE NOTICE 'Voorman timesheets (before): 5';
    RAISE NOTICE 'Voorman timesheets (after): %', voorman_count;
    RAISE NOTICE 'Newly migrated: %', migrated_count;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- STEP 3: MIGRATE RELATED TIMESHEET_ENTRIES
-- ========================================

-- First, get the IDs of newly migrated timesheets
WITH newly_migrated AS (
    SELECT id FROM voorman.timesheets
    WHERE id NOT IN (SELECT timesheet_id FROM voorman.timesheet_entries WHERE timesheet_id IS NOT NULL)
)
-- Then migrate their entries
INSERT INTO voorman.timesheet_entries (
    id, timesheet_id, staff_id, function_id,
    hours_decimal, break_minutes,
    overtime_enabled, overtime_day, overtime_hours,
    notes, created_at, updated_at
)
SELECT
    te.id,
    te.timesheet_id,
    te.staff_id,
    te.function_id,
    te.hours_decimal,
    COALESCE(te.break_minutes, 0),
    COALESCE(te.overtime_enabled, false),
    te.overtime_day,
    te.overtime_hours,
    te.notes,
    te.created_at,
    te.updated_at
FROM public.timesheet_entries te
INNER JOIN newly_migrated nm ON te.timesheet_id = nm.id
WHERE te.id NOT IN (SELECT id FROM voorman.timesheet_entries)
  AND EXISTS (SELECT 1 FROM voorman.timesheets WHERE id = te.timesheet_id)
  AND EXISTS (SELECT 1 FROM public.staff WHERE id = te.staff_id)
  AND EXISTS (SELECT 1 FROM public.functions WHERE id = te.function_id)
ON CONFLICT (id) DO NOTHING;

-- Report entries migration
DO $$
DECLARE
    entries_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO entries_count FROM voorman.timesheet_entries;
    RAISE NOTICE 'Timesheet entries migrated: %', entries_count;
END $$;

-- ========================================
-- STEP 4: MIGRATE RELATED MACHINE_USAGE
-- ========================================

INSERT INTO voorman.machine_usage (
    id, timesheet_id, timesheet_entry_id,
    machine_id, qty_hours, qty_days,
    notes, confirmed, created_at, updated_at
)
SELECT
    mu.id,
    mu.timesheet_id,
    mu.timesheet_entry_id,
    mu.machine_id,
    COALESCE(mu.qty_hours, 0),
    COALESCE(mu.qty_days, 0),
    mu.notes,
    COALESCE(mu.confirmed, false),
    mu.created_at,
    mu.updated_at
FROM public.machine_usage mu
WHERE mu.id NOT IN (SELECT id FROM voorman.machine_usage)
  AND EXISTS (SELECT 1 FROM voorman.timesheets WHERE id = mu.timesheet_id)
  AND EXISTS (SELECT 1 FROM public.machines WHERE id = mu.machine_id)
ON CONFLICT (id) DO NOTHING;

-- Report machine usage migration
DO $$
DECLARE
    machine_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO machine_count FROM voorman.machine_usage;
    RAISE NOTICE 'Machine usage records migrated: %', machine_count;
END $$;

-- ========================================
-- STEP 5: MIGRATE RELATED OVERTIME_HOURS
-- ========================================

INSERT INTO voorman.overtime_hours (
    id, timesheet_id, timesheet_entry_id,
    overtime_type, day, hours, minutes,
    qty_hours, qty_days, notes, confirmed,
    created_at, updated_at
)
SELECT
    oh.id,
    oh.timesheet_id,
    oh.timesheet_entry_id,
    oh.overtime_type,
    oh.day::date,
    oh.hours,
    oh.minutes,
    COALESCE(oh.qty_hours, 0),
    COALESCE(oh.qty_days, 0),
    oh.notes,
    COALESCE(oh.confirmed, false),
    oh.created_at,
    oh.updated_at
FROM public.overtime_hours oh
WHERE oh.id NOT IN (SELECT id FROM voorman.overtime_hours)
  AND EXISTS (SELECT 1 FROM voorman.timesheets WHERE id = oh.timesheet_id)
ON CONFLICT (id) DO NOTHING;

-- Report overtime migration
DO $$
DECLARE
    overtime_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO overtime_count FROM voorman.overtime_hours;
    RAISE NOTICE 'Overtime records migrated: %', overtime_count;
END $$;

-- ========================================
-- STEP 6: UPDATE/CREATE v_timesheets VIEW
-- ========================================

-- Drop and recreate view to ensure it's correct
DROP VIEW IF EXISTS public.v_timesheets CASCADE;

CREATE VIEW public.v_timesheets AS
SELECT
    t.id,
    t.date,
    t.foreman_id,
    t.location_id,
    t.notes,
    t.status,
    t.submitted_at,
    t.created_at,
    t.updated_at
FROM voorman.timesheets t;

-- Grant access to the view
GRANT SELECT ON public.v_timesheets TO authenticated;
GRANT SELECT ON public.v_timesheets TO anon;

COMMENT ON VIEW public.v_timesheets IS 'Compatibility view for voorman.timesheets - allows querying voorman schema via public schema';

-- ========================================
-- STEP 7: FINAL VERIFICATION
-- ========================================

DO $$
DECLARE
    public_timesheets_count INTEGER;
    voorman_timesheets_count INTEGER;
    public_entries_count INTEGER;
    voorman_entries_count INTEGER;
    view_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO public_timesheets_count FROM public.timesheets;
    SELECT COUNT(*) INTO voorman_timesheets_count FROM voorman.timesheets;
    SELECT COUNT(*) INTO public_entries_count FROM public.timesheet_entries;
    SELECT COUNT(*) INTO voorman_entries_count FROM voorman.timesheet_entries;
    SELECT COUNT(*) INTO view_count FROM public.v_timesheets;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FINAL VERIFICATION';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Timesheets:';
    RAISE NOTICE '  public.timesheets:   %', public_timesheets_count;
    RAISE NOTICE '  voorman.timesheets:  %', voorman_timesheets_count;
    RAISE NOTICE '  v_timesheets view:   %', view_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Entries:';
    RAISE NOTICE '  public.timesheet_entries:   %', public_entries_count;
    RAISE NOTICE '  voorman.timesheet_entries:  %', voorman_entries_count;
    RAISE NOTICE '========================================';

    -- Verify migration success
    IF voorman_timesheets_count = public_timesheets_count THEN
        RAISE NOTICE '✅ SUCCESS: All timesheets migrated!';
    ELSE
        RAISE WARNING '⚠️  PARTIAL: % of % timesheets migrated',
            voorman_timesheets_count, public_timesheets_count;
    END IF;

    IF view_count = voorman_timesheets_count THEN
        RAISE NOTICE '✅ SUCCESS: v_timesheets view working correctly!';
    ELSE
        RAISE WARNING '⚠️  VIEW ISSUE: View shows % but table has %',
            view_count, voorman_timesheets_count;
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next step: Test frontend with v_timesheets view
-- Then: Update frontend to use voorman schema directly (optional)
-- Finally: Drop old public tables after thorough testing
-- ========================================
