-- Simple fix for timesheet approval - bypass the problematic trigger
-- This creates a direct update approach without using the view trigger

-- Drop the problematic trigger and function
DROP TRIGGER IF EXISTS update_timesheets_trigger ON public.timesheets;
DROP FUNCTION IF EXISTS public.update_timesheets_view() CASCADE;

-- Create a simple function that directly updates the underlying table
CREATE OR REPLACE FUNCTION public.approve_timesheet_direct(timesheet_id uuid)
RETURNS boolean AS $$
BEGIN
    -- Direct update on the underlying table
    UPDATE voorman.timesheets
    SET 
        status = 'APPROVED',
        updated_at = NOW()
    WHERE id = timesheet_id;
    
    -- Return true if update was successful
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.approve_timesheet_direct(uuid) TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.approve_timesheet_direct(uuid) IS 'Direct timesheet approval function bypassing view trigger issues';
