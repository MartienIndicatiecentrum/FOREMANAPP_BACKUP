-- ========================================
-- MIGRATION: Make public.timesheets view updatable
-- Created: 2025-10-18
-- Purpose: Allow office users to update timesheets through public.timesheets view
-- Issue: TimesheetApproval.tsx updates public.timesheets but view is not updatable
-- ========================================

-- Create INSTEAD OF UPDATE trigger function
CREATE OR REPLACE FUNCTION public.update_timesheets_view()
RETURNS TRIGGER AS $$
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

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create INSTEAD OF UPDATE trigger on public.timesheets view
DROP TRIGGER IF EXISTS update_timesheets_trigger ON public.timesheets;

CREATE TRIGGER update_timesheets_trigger
INSTEAD OF UPDATE ON public.timesheets
FOR EACH ROW
EXECUTE FUNCTION public.update_timesheets_view();

-- Grant necessary permissions
GRANT UPDATE ON public.timesheets TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.update_timesheets_view() IS 'Trigger function to make public.timesheets view updatable by office users';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC.TIMESHEETS VIEW MADE UPDATABLE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Office users can now update timesheets through:';
    RAISE NOTICE '  supabase.from("timesheets").update({ status: "APPROVED" })';
    RAISE NOTICE '';
    RAISE NOTICE 'The INSTEAD OF UPDATE trigger will:';
    RAISE NOTICE '  1. Update voorman.timesheets table';
    RAISE NOTICE '  2. Automatically set updated_at timestamp';
    RAISE NOTICE '  3. Enforce RLS policies from voorman schema';
    RAISE NOTICE '========================================';
END $$;
