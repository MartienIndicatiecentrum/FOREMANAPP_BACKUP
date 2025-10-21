-- Fix timesheet approval trigger error
-- This script fixes the "returned row structure does not match" error

-- Drop existing trigger and function (with CASCADE to handle dependencies)
DROP TRIGGER IF EXISTS update_timesheets_trigger ON public.timesheets;
DROP FUNCTION IF EXISTS public.update_timesheets_view() CASCADE;

-- Create the trigger function with proper RETURN handling
CREATE OR REPLACE FUNCTION public.update_timesheets_view()
RETURNS TRIGGER AS $$
DECLARE
    updated_row voorman.timesheets%ROWTYPE;
BEGIN
    -- Update the underlying voorman.timesheets table
    UPDATE voorman.timesheets
    SET
        date = NEW.date,
        foreman_id = NEW.foreman_id,
        location_id = NEW.location_id,
        status = NEW.status,
        notes = NEW.notes,
        submitted_at = NEW.submitted_at,
        updated_at = NOW()
    WHERE id = NEW.id;

    -- Get the updated row from the underlying table with proper typing
    SELECT * INTO updated_row
    FROM voorman.timesheets
    WHERE id = NEW.id;

    -- Return the updated row with the same structure as the view
    -- Ensure proper data types are maintained
    NEW.id := updated_row.id;
    NEW.date := updated_row.date;
    NEW.foreman_id := updated_row.foreman_id::uuid;
    NEW.location_id := updated_row.location_id::uuid;
    NEW.status := updated_row.status;
    NEW.notes := updated_row.notes;
    NEW.submitted_at := updated_row.submitted_at;
    NEW.created_at := updated_row.created_at;
    NEW.updated_at := updated_row.updated_at;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the INSTEAD OF UPDATE trigger
CREATE TRIGGER update_timesheets_trigger
INSTEAD OF UPDATE ON public.timesheets
FOR EACH ROW
EXECUTE FUNCTION public.update_timesheets_view();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.update_timesheets_view() TO authenticated;
GRANT UPDATE ON public.timesheets TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.update_timesheets_view() IS 'Trigger function to make public.timesheets view updatable by office users';
