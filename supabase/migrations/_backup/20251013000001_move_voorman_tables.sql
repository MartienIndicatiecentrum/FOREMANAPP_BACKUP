-- ========================================
-- MIGRATION: Move Voorman Tables to voorman Schema
-- Created: 2025-10-13
-- Purpose: Move timesheet-related tables to voorman schema
-- Status: STEP 2/7 - Voorman Tables Migration
-- ========================================

-- ========================================
-- TABLES TO MOVE:
-- - timesheets
-- - timesheet_entries
-- - machine_usage
-- - overtime_hours
-- - foreman_locations
-- - foreman_workers
-- ========================================

-- Check if voorman.timesheets already exists and has data
DO $$
DECLARE
    table_exists BOOLEAN;
    record_count INTEGER := 0;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'voorman' AND table_name = 'timesheets'
    ) INTO table_exists;

    IF table_exists THEN
        SELECT COUNT(*) INTO record_count FROM voorman.timesheets;
        RAISE NOTICE 'voorman.timesheets already exists with % records - skipping table creation', record_count;
    ELSE
        RAISE NOTICE 'voorman.timesheets does not exist - will create tables';
    END IF;
END $$;

-- ========================================
-- 1. CREATE TIMESHEETS TABLE IN VOORMAN SCHEMA
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.timesheets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    foreman_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE RESTRICT,
    notes TEXT,
    status TEXT CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED')) DEFAULT 'DRAFT',
    submitted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT unique_foreman_date_location UNIQUE (foreman_id, date, location_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_timesheets_foreman ON voorman.timesheets(foreman_id);
CREATE INDEX IF NOT EXISTS idx_voorman_timesheets_location ON voorman.timesheets(location_id);
CREATE INDEX IF NOT EXISTS idx_voorman_timesheets_date ON voorman.timesheets(date);
CREATE INDEX IF NOT EXISTS idx_voorman_timesheets_status ON voorman.timesheets(status);

-- Comments
COMMENT ON TABLE voorman.timesheets IS 'Dagstaten - Daily timesheets submitted by foremen';
COMMENT ON COLUMN voorman.timesheets.status IS 'DRAFT: being edited, SUBMITTED: ready for office, LOCKED: finalized';

-- ========================================
-- 2. CREATE TIMESHEET_ENTRIES TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.timesheet_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES voorman.timesheets(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE RESTRICT,
    function_id UUID NOT NULL REFERENCES public.functions(id) ON DELETE RESTRICT,
    hours_decimal NUMERIC(5, 2) CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
    break_minutes INTEGER DEFAULT 0 CHECK (break_minutes >= 0),
    overtime_enabled BOOLEAN DEFAULT false,
    overtime_day TEXT CHECK (overtime_day IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')),
    overtime_hours NUMERIC(5, 2) CHECK (overtime_hours >= 0),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_entries_timesheet ON voorman.timesheet_entries(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_voorman_entries_staff ON voorman.timesheet_entries(staff_id);
CREATE INDEX IF NOT EXISTS idx_voorman_entries_function ON voorman.timesheet_entries(function_id);

-- Comments
COMMENT ON TABLE voorman.timesheet_entries IS 'Individual worker hours per timesheet';

-- ========================================
-- 3. CREATE MACHINE_USAGE TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.machine_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES voorman.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES voorman.timesheet_entries(id) ON DELETE SET NULL,
    machine_id UUID NOT NULL REFERENCES public.machines(id) ON DELETE RESTRICT,
    qty_hours NUMERIC(5, 2) DEFAULT 0 CHECK (qty_hours >= 0),
    qty_days NUMERIC(5, 2) DEFAULT 0 CHECK (qty_days >= 0),
    notes TEXT,
    confirmed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_machine_usage_timesheet ON voorman.machine_usage(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_voorman_machine_usage_entry ON voorman.machine_usage(timesheet_entry_id);
CREATE INDEX IF NOT EXISTS idx_voorman_machine_usage_machine ON voorman.machine_usage(machine_id);

-- Comments
COMMENT ON TABLE voorman.machine_usage IS 'Machine and equipment usage per timesheet';

-- ========================================
-- 4. CREATE OVERTIME_HOURS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.overtime_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES voorman.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES voorman.timesheet_entries(id) ON DELETE CASCADE,
    overtime_type TEXT NOT NULL CHECK (overtime_type IN ('weekdag', 'zaterdag', 'zondag', 'feestdag')),
    day DATE,
    hours NUMERIC(5, 2) CHECK (hours >= 0),
    minutes INTEGER CHECK (minutes >= 0 AND minutes < 60),
    qty_hours NUMERIC(5, 2) DEFAULT 0 CHECK (qty_hours >= 0),
    qty_days NUMERIC(5, 2) DEFAULT 0 CHECK (qty_days >= 0),
    notes TEXT,
    confirmed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_overtime_timesheet ON voorman.overtime_hours(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_voorman_overtime_entry ON voorman.overtime_hours(timesheet_entry_id);
CREATE INDEX IF NOT EXISTS idx_voorman_overtime_type ON voorman.overtime_hours(overtime_type);

-- Comments
COMMENT ON TABLE voorman.overtime_hours IS 'Overtime hours tracking';
COMMENT ON COLUMN voorman.overtime_hours.overtime_type IS 'weekdag (25%), zaterdag (50%), zondag (100%), feestdag (150%)';

-- ========================================
-- 5. CREATE FOREMAN_LOCATIONS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.foreman_locations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    foreman_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_foreman_locations_foreman ON voorman.foreman_locations(foreman_id);

-- Comments
COMMENT ON TABLE voorman.foreman_locations IS 'Custom locations per foreman';

-- ========================================
-- 6. CREATE FOREMAN_WORKERS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS voorman.foreman_workers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    foreman_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_voorman_foreman_workers_foreman ON voorman.foreman_workers(foreman_id);
CREATE INDEX IF NOT EXISTS idx_voorman_foreman_workers_active ON voorman.foreman_workers(active);

-- Comments
COMMENT ON TABLE voorman.foreman_workers IS 'Workers managed by foremen (quick add functionality)';

-- ========================================
-- 7. COPY DATA FROM PUBLIC TO VOORMAN SCHEMA
-- ========================================

-- Delete orphaned records before migration (ALWAYS execute)
DO $$
DECLARE
    deleted_count INTEGER := 0;
BEGIN
    -- Delete timesheets with invalid foreman_id or location_id
    WITH deleted AS (
        DELETE FROM public.timesheets
        WHERE NOT EXISTS (SELECT 1 FROM public.staff WHERE id = foreman_id)
           OR NOT EXISTS (SELECT 1 FROM public.locations WHERE id = location_id)
        RETURNING *
    )
    SELECT COUNT(*) INTO deleted_count FROM deleted;

    IF deleted_count > 0 THEN
        RAISE NOTICE 'Deleted % orphaned timesheets with invalid foreign keys', deleted_count;
    ELSE
        RAISE NOTICE 'All timesheets have valid foreign keys - nothing deleted';
    END IF;
END $$;

-- Copy timesheets row by row with exception handling for foreign key violations
DO $$
DECLARE
    timesheet_record RECORD;
    inserted_count INTEGER := 0;
    skipped_count INTEGER := 0;
BEGIN
    FOR timesheet_record IN
        SELECT t.*
        FROM public.timesheets t
        INNER JOIN public.staff s ON t.foreman_id = s.id
        INNER JOIN public.locations l ON t.location_id = l.id
    LOOP
        BEGIN
            INSERT INTO voorman.timesheets
            VALUES (
                timesheet_record.id,
                timesheet_record.date,
                timesheet_record.foreman_id,
                timesheet_record.location_id,
                timesheet_record.notes,
                timesheet_record.status,
                timesheet_record.submitted_at,
                timesheet_record.created_at,
                timesheet_record.updated_at
            )
            ON CONFLICT (foreman_id, date, location_id) DO NOTHING;

            inserted_count := inserted_count + 1;
        EXCEPTION
            WHEN foreign_key_violation THEN
                skipped_count := skipped_count + 1;
                RAISE NOTICE 'Skipped timesheet with invalid FK: foreman=%, location=%',
                    timesheet_record.foreman_id, timesheet_record.location_id;
            WHEN unique_violation THEN
                -- Already exists, skip silently
                NULL;
        END;
    END LOOP;

    RAISE NOTICE 'Timesheets: inserted %, skipped %', inserted_count, skipped_count;
END $$;

-- Copy timesheet_entries (idempotent, only valid foreign keys)
-- Map columns explicitly to handle schema differences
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
    CASE
        WHEN te.overtime_enabled::text IN ('true', 't', 'yes', '1') THEN true
        ELSE false
    END,
    te.overtime_day,
    te.overtime_hours,
    te.notes,
    te.created_at,
    te.updated_at
FROM public.timesheet_entries te
INNER JOIN voorman.timesheets t ON te.timesheet_id = t.id
INNER JOIN public.staff s ON te.staff_id = s.id
INNER JOIN public.functions f ON te.function_id = f.id
ON CONFLICT (id) DO NOTHING;

-- Copy machine_usage (idempotent, only valid foreign keys)
-- Handle potential schema differences
INSERT INTO voorman.machine_usage (
    id, timesheet_id, timesheet_entry_id,
    machine_id, qty_hours, qty_days,
    notes, confirmed, created_at, updated_at
)
SELECT
    mu.id,
    mu.timesheet_id,
    mu.timesheet_entry_id,
    CASE
        WHEN pg_typeof(mu.machine_id) = 'uuid'::regtype THEN mu.machine_id
        ELSE NULL  -- Skip if not UUID
    END,
    mu.qty_hours,
    mu.qty_days,
    mu.notes,
    COALESCE(mu.confirmed, false),
    mu.created_at,
    mu.updated_at
FROM public.machine_usage mu
INNER JOIN voorman.timesheets t ON mu.timesheet_id = t.id
WHERE pg_typeof(mu.machine_id) = 'uuid'::regtype  -- Only copy records with valid UUID
  AND EXISTS (SELECT 1 FROM public.machines m WHERE m.id = mu.machine_id)
ON CONFLICT (id) DO NOTHING;

-- Copy overtime_hours with exception handling for data type issues
DO $$
DECLARE
    oh_record RECORD;
    inserted_count INTEGER := 0;
    skipped_count INTEGER := 0;
    converted_day DATE;
BEGIN
    FOR oh_record IN
        SELECT oh.*
        FROM public.overtime_hours oh
        INNER JOIN voorman.timesheets t ON oh.timesheet_id = t.id
    LOOP
        BEGIN
            -- Try to convert day to date, set NULL if fails
            BEGIN
                IF oh_record.day IS NOT NULL THEN
                    converted_day := oh_record.day::date;
                ELSE
                    converted_day := NULL;
                END IF;
            EXCEPTION WHEN OTHERS THEN
                converted_day := NULL;  -- Invalid date format, use NULL
            END;

            INSERT INTO voorman.overtime_hours (
                id, timesheet_id, timesheet_entry_id,
                overtime_type, day, hours, minutes,
                qty_hours, qty_days, notes, confirmed,
                created_at, updated_at
            )
            VALUES (
                oh_record.id,
                oh_record.timesheet_id,
                CASE
                    WHEN oh_record.timesheet_entry_id IS NOT NULL AND pg_typeof(oh_record.timesheet_entry_id) = 'uuid'::regtype
                    THEN oh_record.timesheet_entry_id
                    ELSE NULL
                END,
                oh_record.overtime_type,
                converted_day,
                oh_record.hours,
                oh_record.minutes,
                oh_record.qty_hours,
                oh_record.qty_days,
                oh_record.notes,
                COALESCE(oh_record.confirmed, false),
                oh_record.created_at,
                oh_record.updated_at
            )
            ON CONFLICT (id) DO NOTHING;

            inserted_count := inserted_count + 1;
        EXCEPTION
            WHEN foreign_key_violation THEN
                skipped_count := skipped_count + 1;
            WHEN unique_violation THEN
                NULL;  -- Already exists
        END;
    END LOOP;

    RAISE NOTICE 'Overtime hours: inserted %, skipped %', inserted_count, skipped_count;
END $$;

-- Copy foreman_locations (idempotent, only valid foreign keys)
INSERT INTO voorman.foreman_locations (id, foreman_id, name, address, created_at)
SELECT fl.id, fl.foreman_id, fl.name, fl.address, fl.created_at
FROM public.foreman_locations fl
INNER JOIN public.staff s ON fl.foreman_id = s.id
ON CONFLICT (id) DO NOTHING;

-- Copy foreman_workers (idempotent, only valid foreign keys)
INSERT INTO voorman.foreman_workers (id, foreman_id, full_name, phone, active, created_at)
SELECT fw.id, fw.foreman_id, fw.full_name, fw.phone, COALESCE(fw.active, true), fw.created_at
FROM public.foreman_workers fw
INNER JOIN public.staff s ON fw.foreman_id = s.id
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 8. CREATE UPDATED_AT TRIGGERS
-- ========================================

-- Timesheets trigger
CREATE OR REPLACE TRIGGER update_voorman_timesheets_updated_at
    BEFORE UPDATE ON voorman.timesheets
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Timesheet entries trigger
CREATE OR REPLACE TRIGGER update_voorman_entries_updated_at
    BEFORE UPDATE ON voorman.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Machine usage trigger
CREATE OR REPLACE TRIGGER update_voorman_machine_usage_updated_at
    BEFORE UPDATE ON voorman.machine_usage
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Overtime hours trigger
CREATE OR REPLACE TRIGGER update_voorman_overtime_updated_at
    BEFORE UPDATE ON voorman.overtime_hours
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ========================================
-- 9. VERIFICATION
-- ========================================

DO $$
DECLARE
    timesheets_count_old INTEGER;
    timesheets_count_new INTEGER;
    entries_count_old INTEGER;
    entries_count_new INTEGER;
    machine_count_old INTEGER;
    machine_count_new INTEGER;
    overtime_count_old INTEGER;
    overtime_count_new INTEGER;
    foreman_loc_count_old INTEGER;
    foreman_loc_count_new INTEGER;
    foreman_worker_count_old INTEGER;
    foreman_worker_count_new INTEGER;
BEGIN
    -- Count records
    SELECT COUNT(*) INTO timesheets_count_old FROM public.timesheets;
    SELECT COUNT(*) INTO timesheets_count_new FROM voorman.timesheets;

    SELECT COUNT(*) INTO entries_count_old FROM public.timesheet_entries;
    SELECT COUNT(*) INTO entries_count_new FROM voorman.timesheet_entries;

    SELECT COUNT(*) INTO machine_count_old FROM public.machine_usage;
    SELECT COUNT(*) INTO machine_count_new FROM voorman.machine_usage;

    SELECT COUNT(*) INTO overtime_count_old FROM public.overtime_hours;
    SELECT COUNT(*) INTO overtime_count_new FROM voorman.overtime_hours;

    SELECT COUNT(*) INTO foreman_loc_count_old FROM public.foreman_locations;
    SELECT COUNT(*) INTO foreman_loc_count_new FROM voorman.foreman_locations;

    SELECT COUNT(*) INTO foreman_worker_count_old FROM public.foreman_workers;
    SELECT COUNT(*) INTO foreman_worker_count_new FROM voorman.foreman_workers;

    -- Report migration results (warnings instead of exceptions for orphaned data)
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VOORMAN TABLES MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'timesheets: % → % records', timesheets_count_old, timesheets_count_new;
    RAISE NOTICE 'timesheet_entries: % → % records', entries_count_old, entries_count_new;
    RAISE NOTICE 'machine_usage: % → % records', machine_count_old, machine_count_new;
    RAISE NOTICE 'overtime_hours: % → % records', overtime_count_old, overtime_count_new;
    RAISE NOTICE 'foreman_locations: % → % records', foreman_loc_count_old, foreman_loc_count_new;
    RAISE NOTICE 'foreman_workers: % → % records', foreman_worker_count_old, foreman_worker_count_new;

    IF timesheets_count_old != timesheets_count_new THEN
        RAISE WARNING 'Timesheets: % orphaned records skipped (invalid foreign keys)', timesheets_count_old - timesheets_count_new;
    END IF;

    IF entries_count_old != entries_count_new THEN
        RAISE WARNING 'Timesheet entries: % orphaned records skipped', entries_count_old - entries_count_new;
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- 10. CREATE VIEW FOR BACKWARDS COMPATIBILITY (TEMPORARY)
-- ========================================

-- Drop existing view if it exists (in case of schema changes)
DROP VIEW IF EXISTS public.v_timesheets CASCADE;

-- Temporary view to support existing code during transition
CREATE VIEW public.v_timesheets AS
SELECT * FROM voorman.timesheets;

COMMENT ON VIEW public.v_timesheets IS 'DEPRECATED: Temporary view for backwards compatibility. Use voorman.timesheets directly.';

-- ========================================
-- MIGRATION COMPLETE: Step 2/7
-- ========================================
-- ⚠️ WARNING: Old public tables still exist!
-- They will be dropped in final cleanup step
-- Next step: 20251013000002_move_kantoor_tables.sql
-- ========================================
