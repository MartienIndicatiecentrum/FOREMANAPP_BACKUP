-- ========================================
-- MIGRATION: Add submitted_at column to timesheets table
-- Created: 2025-10-10 14:36
-- Purpose: Fix missing submitted_at column error
-- ========================================

-- Add submitted_at column to timesheets table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'timesheets'
        AND column_name = 'submitted_at'
    ) THEN
        ALTER TABLE public.timesheets
        ADD COLUMN submitted_at timestamptz;

        RAISE NOTICE 'Column submitted_at added to timesheets table';
    ELSE
        RAISE NOTICE 'Column submitted_at already exists in timesheets table';
    END IF;
END$$;

-- Add comment for documentation
COMMENT ON COLUMN public.timesheets.submitted_at IS 'Timestamp when the timesheet was submitted (status changed to SUBMITTED)';

-- Create index for faster queries on submitted timesheets
CREATE INDEX IF NOT EXISTS idx_timesheets_submitted_at ON public.timesheets(submitted_at);

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'timesheets'
AND column_name = 'submitted_at';

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
