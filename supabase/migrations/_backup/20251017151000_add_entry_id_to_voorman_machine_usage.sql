-- ========================================
-- ADD timesheet_entry_id TO voorman.machine_usage and voorman.overtime_hours
-- Issue: Column exists in public schema but not in voorman schema
-- Error: "column machine_usage.timesheet_entry_id does not exist"
-- ========================================

-- Step 1: Add timesheet_entry_id to voorman.machine_usage
ALTER TABLE voorman.machine_usage
ADD COLUMN IF NOT EXISTS timesheet_entry_id UUID REFERENCES voorman.timesheet_entries(id) ON DELETE CASCADE;

-- Step 2: Add timesheet_entry_id to voorman.overtime_hours
ALTER TABLE voorman.overtime_hours
ADD COLUMN IF NOT EXISTS timesheet_entry_id UUID REFERENCES voorman.timesheet_entries(id) ON DELETE CASCADE;

-- Step 3: Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_voorman_machine_usage_entry_id
ON voorman.machine_usage(timesheet_entry_id)
WHERE timesheet_entry_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_voorman_overtime_hours_entry_id
ON voorman.overtime_hours(timesheet_entry_id)
WHERE timesheet_entry_id IS NOT NULL;

-- Step 4: Add confirmed status columns
ALTER TABLE voorman.machine_usage
ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT false;

ALTER TABLE voorman.overtime_hours
ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT false;

-- Step 5: Add day column to overtime_hours
ALTER TABLE voorman.overtime_hours
ADD COLUMN IF NOT EXISTS day TEXT CHECK (day IN ('Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'));

-- Step 6: Add hours and minutes columns to overtime_hours
ALTER TABLE voorman.overtime_hours
ADD COLUMN IF NOT EXISTS hours INTEGER DEFAULT 0 CHECK (hours >= 0 AND hours <= 24);

ALTER TABLE voorman.overtime_hours
ADD COLUMN IF NOT EXISTS minutes INTEGER DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 59);

-- Step 7: Add comments for documentation
COMMENT ON COLUMN voorman.machine_usage.timesheet_entry_id IS
'Optional link to specific worker entry (timesheet_entry). If NULL, applies to entire timesheet.';

COMMENT ON COLUMN voorman.overtime_hours.timesheet_entry_id IS
'Optional link to specific worker entry (timesheet_entry). If NULL, applies to entire timesheet.';

COMMENT ON COLUMN voorman.overtime_hours.day IS
'Day of the week: Ma, Di, Wo, Do, Vr, Za, Zo';

COMMENT ON COLUMN voorman.overtime_hours.hours IS
'Overtime hours (0-24)';

COMMENT ON COLUMN voorman.overtime_hours.minutes IS
'Overtime minutes (0-59)';

COMMENT ON COLUMN voorman.machine_usage.confirmed IS
'Confirmation status for billing and administration';

COMMENT ON COLUMN voorman.overtime_hours.confirmed IS
'Confirmation status for billing and administration';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ADDED: timesheet_entry_id to voorman tables';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Updated tables:';
    RAISE NOTICE '  - voorman.machine_usage';
    RAISE NOTICE '  - voorman.overtime_hours';
    RAISE NOTICE '';
    RAISE NOTICE 'Added columns:';
    RAISE NOTICE '  - timesheet_entry_id (UUID, optional FK)';
    RAISE NOTICE '  - confirmed (BOOLEAN)';
    RAISE NOTICE '  - day (TEXT, for overtime_hours)';
    RAISE NOTICE '  - hours (INTEGER, for overtime_hours)';
    RAISE NOTICE '  - minutes (INTEGER, for overtime_hours)';
    RAISE NOTICE '';
    RAISE NOTICE 'Indexes created for performance';
    RAISE NOTICE '========================================';
END $$;
