-- Add custom_hourly_rate column to timesheet_entries table
-- This allows storing a custom hourly rate per timesheet entry

ALTER TABLE public.timesheet_entries
ADD COLUMN IF NOT EXISTS custom_hourly_rate DECIMAL(10,2) DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.timesheet_entries.custom_hourly_rate IS
'Custom hourly rate for this specific timesheet entry. If NULL, use the default rate from staff member.';

-- Add check constraint to ensure positive rates
ALTER TABLE public.timesheet_entries
ADD CONSTRAINT check_custom_hourly_rate_positive
CHECK (custom_hourly_rate IS NULL OR custom_hourly_rate >= 0);
