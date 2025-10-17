-- ========================================
-- ADD ZZP COLUMN TO VOORMAN.TIMESHEET_ENTRIES TABLE AND UPDATE VIEW
-- Issue: zzp column missing from voorman.timesheet_entries table and public view
-- Error: "Could not find the 'zzp' column of 'timesheet_entries'"
-- ========================================

-- Step 1: Add zzp column to the ACTUAL TABLE (voorman schema)
ALTER TABLE voorman.timesheet_entries
ADD COLUMN IF NOT EXISTS zzp BOOLEAN DEFAULT false;

-- Add index for reporting and filtering
CREATE INDEX IF NOT EXISTS idx_voorman_timesheet_entries_zzp
ON voorman.timesheet_entries(zzp)
WHERE zzp = true;

-- Add comment for documentation
COMMENT ON COLUMN voorman.timesheet_entries.zzp IS
'Snapshot of staff ZZP status at time of entry creation. Used for rate calculation and invoicing.';

-- Step 2: Update existing entries with ZZP status from staff table
UPDATE voorman.timesheet_entries te
SET zzp = (s.zzp = 'true')
FROM public.staff s
WHERE te.staff_id = s.id
  AND te.zzp IS NULL OR te.zzp = false;

-- Step 3: Recreate the VIEW with zzp column
DROP VIEW IF EXISTS public.timesheet_entries CASCADE;

CREATE OR REPLACE VIEW public.timesheet_entries AS
SELECT
    te.id,
    te.timesheet_id,
    te.staff_id,
    te.function_id,
    te.hours_decimal,
    te.break_minutes,
    te.overtime_enabled,
    te.overtime_day,
    te.overtime_hours,
    te.notes,
    te.zzp,                        -- ADDED
    te.created_at,
    te.updated_at
FROM voorman.timesheet_entries te;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timesheet_entries TO authenticated;

-- Set security mode
ALTER VIEW public.timesheet_entries SET (security_invoker = false);

-- Add comment
COMMENT ON VIEW public.timesheet_entries IS 'Public view of voorman.timesheet_entries with all columns including zzp';

-- Step 4: Update INSERT trigger to handle zzp
CREATE OR REPLACE FUNCTION public.timesheet_entries_insert()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO voorman.timesheet_entries (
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
        zzp                        -- ADDED
    ) VALUES (
        COALESCE(NEW.id, gen_random_uuid()),
        NEW.timesheet_id,
        NEW.staff_id,
        NEW.function_id,
        NEW.hours_decimal,
        COALESCE(NEW.break_minutes, 0),
        COALESCE(NEW.overtime_enabled, false),
        NEW.overtime_day,
        NEW.overtime_hours,
        NEW.notes,
        COALESCE(NEW.zzp, false)   -- ADDED
    ) RETURNING * INTO NEW;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Update UPDATE trigger to handle zzp
CREATE OR REPLACE FUNCTION public.timesheet_entries_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE voorman.timesheet_entries
    SET
        timesheet_id = NEW.timesheet_id,
        staff_id = NEW.staff_id,
        function_id = NEW.function_id,
        hours_decimal = NEW.hours_decimal,
        break_minutes = NEW.break_minutes,
        overtime_enabled = NEW.overtime_enabled,
        overtime_day = NEW.overtime_day,
        overtime_hours = NEW.overtime_hours,
        notes = NEW.notes,
        zzp = NEW.zzp,             -- ADDED
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING * INTO NEW;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate triggers (they were dropped with CASCADE)
DROP TRIGGER IF EXISTS instead_of_insert_timesheet_entries ON public.timesheet_entries;
CREATE TRIGGER instead_of_insert_timesheet_entries
    INSTEAD OF INSERT ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_insert();

DROP TRIGGER IF EXISTS instead_of_update_timesheet_entries ON public.timesheet_entries;
CREATE TRIGGER instead_of_update_timesheet_entries
    INSTEAD OF UPDATE ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_update();

-- DELETE trigger doesn't need zzp changes, but recreate after CASCADE
DROP TRIGGER IF EXISTS instead_of_delete_timesheet_entries ON public.timesheet_entries;
CREATE TRIGGER instead_of_delete_timesheet_entries
    INSTEAD OF DELETE ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_delete();

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP COLUMN ADDED SUCCESSFULLY';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added zzp column to:';
    RAISE NOTICE '  - voorman.timesheet_entries (table)';
    RAISE NOTICE '  - public.timesheet_entries (view)';
    RAISE NOTICE '';
    RAISE NOTICE 'Updated triggers to handle zzp column';
    RAISE NOTICE 'Index created: idx_voorman_timesheet_entries_zzp';
    RAISE NOTICE '========================================';
END $$;
