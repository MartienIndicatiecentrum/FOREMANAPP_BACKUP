-- Migration: Add hours_decimal column to timesheet_entries table
-- This column will store the total hours (regular + overtime) for compatibility with existing code

-- Add the hours_decimal column
ALTER TABLE public.timesheet_entries 
ADD COLUMN IF NOT EXISTS hours_decimal DECIMAL(5,2);

-- Update existing records to calculate hours_decimal from regular_hours + overtime_hours
UPDATE public.timesheet_entries 
SET hours_decimal = COALESCE(regular_hours, 0) + COALESCE(overtime_hours, 0)
WHERE hours_decimal IS NULL;

-- Add a comment to document the column
COMMENT ON COLUMN public.timesheet_entries.hours_decimal IS 'Total hours (regular_hours + overtime_hours) for compatibility with frontend code';
