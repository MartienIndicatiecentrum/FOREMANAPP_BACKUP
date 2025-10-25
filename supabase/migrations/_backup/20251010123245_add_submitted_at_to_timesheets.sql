-- ========================================
-- MIGRATION: Add submitted_at column to timesheets
-- Created: 2025-10-10
-- Purpose: Add timestamp tracking for when timesheets are submitted
-- ========================================

-- Add submitted_at column to timesheets table
ALTER TABLE public.timesheets
ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

-- Add comment for documentation
COMMENT ON COLUMN public.timesheets.submitted_at IS 'Timestamp when the timesheet was submitted (status changed to SUBMITTED)';

-- Create index for faster queries on submitted timesheets
CREATE INDEX IF NOT EXISTS idx_timesheets_submitted_at ON public.timesheets(submitted_at);

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
