-- Migration: Add trigger to automatically maintain hours_decimal column
-- This ensures hours_decimal is always in sync with regular_hours + overtime_hours

-- Create function to calculate hours_decimal
CREATE OR REPLACE FUNCTION calculate_hours_decimal()
RETURNS TRIGGER AS $$
BEGIN
  NEW.hours_decimal := COALESCE(NEW.regular_hours, 0) + COALESCE(NEW.overtime_hours, 0);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on INSERT and UPDATE
DROP TRIGGER IF EXISTS timesheet_entries_hours_decimal_trigger ON public.timesheet_entries;

CREATE TRIGGER timesheet_entries_hours_decimal_trigger
  BEFORE INSERT OR UPDATE OF regular_hours, overtime_hours ON public.timesheet_entries
  FOR EACH ROW
  EXECUTE FUNCTION calculate_hours_decimal();

-- Update any existing NULL or zero values
UPDATE public.timesheet_entries
SET hours_decimal = COALESCE(regular_hours, 0) + COALESCE(overtime_hours, 0)
WHERE hours_decimal IS NULL OR hours_decimal = 0;
