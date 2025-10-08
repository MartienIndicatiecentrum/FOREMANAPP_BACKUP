-- Add overtime support to timesheet_entries table

-- Create enum for days of the week
CREATE TYPE public.day_of_week AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- Add overtime columns to timesheet_entries
ALTER TABLE public.timesheet_entries
ADD COLUMN overtime_enabled BOOLEAN DEFAULT false,
ADD COLUMN overtime_day public.day_of_week,
ADD COLUMN overtime_hours DECIMAL(5,2) CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24));

-- Add comment to explain overtime percentages
COMMENT ON COLUMN public.timesheet_entries.overtime_day IS 'Day of week for overtime calculation: Monday-Friday = +25%, Saturday = +50%, Sunday = +100%';
COMMENT ON COLUMN public.timesheet_entries.overtime_hours IS 'Number of overtime hours worked';
COMMENT ON COLUMN public.timesheet_entries.overtime_enabled IS 'Indicates if overtime was worked for this entry';
