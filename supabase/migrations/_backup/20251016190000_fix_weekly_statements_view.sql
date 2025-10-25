-- ========================================
-- MIGRATION: Fix Weekly Statements View - Ensure total_hours column exists
-- Created: 2025-10-16 19:00
-- Purpose: Recreate public.weekly_statements view to fix missing total_hours column
-- ========================================

-- Drop and recreate the view with all correct columns
DROP VIEW IF EXISTS public.weekly_statements CASCADE;

CREATE OR REPLACE VIEW public.weekly_statements AS
SELECT
    ws.id,
    ws.project_id,
    ws.week_number,
    ws.year,
    ws.week_start,
    ws.week_end,
    ws.status,
    ws.total_hours,
    ws.total_staff_costs,
    ws.total_machine_costs,
    ws.total_overtime_costs,
    ws.total_costs,
    ws.btw_percentage,
    ws.btw_amount,
    ws.total_including_btw,
    ws.payment_date,
    ws.payment_reference,
    ws.notes,
    ws.internal_notes,
    ws.attachments,
    ws.created_at,
    ws.updated_at,
    ws.created_by,
    ws.approved_by,
    ws.approved_at
FROM kantoor.weekly_statements ws;

COMMENT ON VIEW public.weekly_statements IS 'Public view for weekly statements - delegates to kantoor.weekly_statements with RLS';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statements TO service_role;

-- Set view security options
ALTER VIEW public.weekly_statements SET (security_barrier = true);
ALTER VIEW public.weekly_statements SET (security_invoker = false);

-- Recreate INSERT trigger
CREATE OR REPLACE FUNCTION public.weekly_statements_insert_trigger()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO kantoor.weekly_statements (
        project_id, week_number, year, week_start, week_end,
        status, total_hours, total_staff_costs, total_machine_costs,
        total_overtime_costs, total_costs, btw_percentage,
        payment_date, payment_reference, notes, internal_notes,
        attachments, created_by, approved_by, approved_at
    )
    VALUES (
        NEW.project_id, NEW.week_number, NEW.year, NEW.week_start, NEW.week_end,
        NEW.status, NEW.total_hours, NEW.total_staff_costs, NEW.total_machine_costs,
        NEW.total_overtime_costs, NEW.total_costs, NEW.btw_percentage,
        NEW.payment_date, NEW.payment_reference, NEW.notes, NEW.internal_notes,
        NEW.attachments, NEW.created_by, NEW.approved_by, NEW.approved_at
    )
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER weekly_statements_insert
    INSTEAD OF INSERT ON public.weekly_statements
    FOR EACH ROW
    EXECUTE FUNCTION public.weekly_statements_insert_trigger();

-- Recreate UPDATE trigger
CREATE OR REPLACE FUNCTION public.weekly_statements_update_trigger()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE kantoor.weekly_statements
    SET
        project_id = NEW.project_id,
        week_number = NEW.week_number,
        year = NEW.year,
        week_start = NEW.week_start,
        week_end = NEW.week_end,
        status = NEW.status,
        total_hours = NEW.total_hours,
        total_staff_costs = NEW.total_staff_costs,
        total_machine_costs = NEW.total_machine_costs,
        total_overtime_costs = NEW.total_overtime_costs,
        total_costs = NEW.total_costs,
        btw_percentage = NEW.btw_percentage,
        payment_date = NEW.payment_date,
        payment_reference = NEW.payment_reference,
        notes = NEW.notes,
        internal_notes = NEW.internal_notes,
        attachments = NEW.attachments,
        approved_by = NEW.approved_by,
        approved_at = NEW.approved_at,
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER weekly_statements_update
    INSTEAD OF UPDATE ON public.weekly_statements
    FOR EACH ROW
    EXECUTE FUNCTION public.weekly_statements_update_trigger();

-- Recreate DELETE trigger
CREATE OR REPLACE FUNCTION public.weekly_statements_delete_trigger()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM kantoor.weekly_statements WHERE id = OLD.id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER weekly_statements_delete
    INSTEAD OF DELETE ON public.weekly_statements
    FOR EACH ROW
    EXECUTE FUNCTION public.weekly_statements_delete_trigger();

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WEEKLY STATEMENTS VIEW FIX COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'View recreated: public.weekly_statements ✓';
    RAISE NOTICE 'Triggers recreated: INSERT, UPDATE, DELETE ✓';
    RAISE NOTICE 'Column total_hours should now be accessible ✓';
    RAISE NOTICE '========================================';
END $$;
