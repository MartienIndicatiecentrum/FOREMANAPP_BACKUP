-- ========================================
-- MIGRATION: Final fix for timesheets UPDATE trigger
-- Created: 2025-10-19
-- Purpose: Fix trigger to properly handle UPDATE operations on public.timesheets view
-- Issue: 400 Bad Request when updating timesheet status in TimesheetApproval
-- ========================================

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS update_timesheets_trigger ON public.timesheets;
DROP FUNCTION IF EXISTS public.update_timesheets_view();

-- Create the trigger function with proper RETURN handling
CREATE OR REPLACE FUNCTION public.update_timesheets_view()
RETURNS TRIGGER AS $$
DECLARE
    updated_row RECORD;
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

    -- Get the updated row from the underlying table
    SELECT * INTO updated_row
    FROM voorman.timesheets
    WHERE id = NEW.id;

    -- Return the updated row with the same structure as the view
    NEW.id := updated_row.id;
    NEW.date := updated_row.date;
    NEW.foreman_id := updated_row.foreman_id;
    NEW.location_id := updated_row.location_id;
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

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'TIMESHEETS UPDATE TRIGGER FINAL FIX';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Recreated trigger function with proper row handling';
    RAISE NOTICE '  ✓ Fixed UPDATE operations on public.timesheets view';
    RAISE NOTICE '  ✓ Should resolve 400 Bad Request errors';
    RAISE NOTICE '';
    RAISE NOTICE 'Test with:';
    RAISE NOTICE '  UPDATE public.timesheets';
    RAISE NOTICE '  SET status = ''APPROVED''';
    RAISE NOTICE '  WHERE id = ''<uuid>'';';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
