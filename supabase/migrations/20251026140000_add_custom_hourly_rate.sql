-- Add custom_hourly_rate column to timesheet_entries table
-- This allows overriding the default staff hourly rate for specific entries

ALTER TABLE public.timesheet_entries
ADD COLUMN IF NOT EXISTS custom_hourly_rate DECIMAL(10,2);

COMMENT ON COLUMN public.timesheet_entries.custom_hourly_rate IS 'Custom hourly rate for this specific entry, overrides the default staff hourly rate';
