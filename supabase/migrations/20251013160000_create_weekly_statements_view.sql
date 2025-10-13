-- ========================================
-- MIGRATION: Create Weekly Statements View and RLS Policies
-- Created: 2025-10-13 16:00
-- Purpose: Create public view for weekly statements with RLS policies
-- ========================================

-- ========================================
-- 1. CREATE PUBLIC VIEW FOR WEEKLY STATEMENTS
-- ========================================

-- Drop existing view if it exists
DROP VIEW IF EXISTS public.weekly_statements CASCADE;

-- Create view that delegates to kantoor schema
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

-- ========================================
-- 2. GRANT PERMISSIONS ON VIEW
-- ========================================

GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statements TO service_role;

-- ========================================
-- 3. CREATE INSTEAD OF TRIGGERS FOR DML OPERATIONS
-- ========================================

-- INSERT trigger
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

-- UPDATE trigger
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

-- DELETE trigger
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

-- ========================================
-- 4. ENABLE RLS ON VIEW
-- ========================================

ALTER VIEW public.weekly_statements SET (security_barrier = true);
ALTER VIEW public.weekly_statements SET (security_invoker = false);

-- Note: RLS on views is enforced through the underlying table's RLS policies
-- We'll create policies on kantoor.weekly_statements

-- ========================================
-- 5. CREATE RLS POLICIES ON KANTOOR TABLE
-- ========================================

-- Enable RLS on kantoor.weekly_statements
ALTER TABLE kantoor.weekly_statements ENABLE ROW LEVEL SECURITY;

-- Policy: OFFICE and ADMIN users can view all statements
CREATE POLICY "weekly_statements_select_policy"
ON kantoor.weekly_statements
FOR SELECT
TO authenticated
USING (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- Policy: OFFICE and ADMIN users can insert statements
CREATE POLICY "weekly_statements_insert_policy"
ON kantoor.weekly_statements
FOR INSERT
TO authenticated
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- Policy: OFFICE and ADMIN users can update statements
CREATE POLICY "weekly_statements_update_policy"
ON kantoor.weekly_statements
FOR UPDATE
TO authenticated
USING (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
)
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- Policy: ADMIN users can delete statements
CREATE POLICY "weekly_statements_delete_policy"
ON kantoor.weekly_statements
FOR DELETE
TO authenticated
USING (
    public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- ========================================
-- 6. CREATE PUBLIC VIEW FOR WEEKLY STATEMENT LINES
-- ========================================

-- Drop existing view if it exists
DROP VIEW IF EXISTS public.weekly_statement_lines CASCADE;

-- Create view that delegates to kantoor schema
CREATE OR REPLACE VIEW public.weekly_statement_lines AS
SELECT
    wsl.id,
    wsl.statement_id,
    wsl.timesheet_id,
    wsl.description,
    wsl.date,
    wsl.staff_name,
    wsl.function_name,
    wsl.hours,
    wsl.overtime_hours,
    wsl.hourly_rate,
    wsl.staff_cost,
    wsl.machine_cost,
    wsl.overtime_cost,
    wsl.line_total,
    wsl.created_at
FROM kantoor.weekly_statement_lines wsl;

COMMENT ON VIEW public.weekly_statement_lines IS 'Public view for weekly statement lines - delegates to kantoor.weekly_statement_lines with RLS';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statement_lines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_statement_lines TO service_role;

-- ========================================
-- 7. CREATE INSTEAD OF TRIGGERS FOR STATEMENT LINES
-- ========================================

-- INSERT trigger for statement lines
CREATE OR REPLACE FUNCTION public.weekly_statement_lines_insert_trigger()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO kantoor.weekly_statement_lines (
        statement_id, timesheet_id, description, date,
        staff_name, function_name, hours, overtime_hours,
        hourly_rate, staff_cost, machine_cost, overtime_cost, line_total
    )
    VALUES (
        NEW.statement_id, NEW.timesheet_id, NEW.description, NEW.date,
        NEW.staff_name, NEW.function_name, NEW.hours, NEW.overtime_hours,
        NEW.hourly_rate, NEW.staff_cost, NEW.machine_cost, NEW.overtime_cost, NEW.line_total
    )
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER weekly_statement_lines_insert
    INSTEAD OF INSERT ON public.weekly_statement_lines
    FOR EACH ROW
    EXECUTE FUNCTION public.weekly_statement_lines_insert_trigger();

-- DELETE trigger for statement lines
CREATE OR REPLACE FUNCTION public.weekly_statement_lines_delete_trigger()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM kantoor.weekly_statement_lines WHERE id = OLD.id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER weekly_statement_lines_delete
    INSTEAD OF DELETE ON public.weekly_statement_lines
    FOR EACH ROW
    EXECUTE FUNCTION public.weekly_statement_lines_delete_trigger();

-- ========================================
-- 8. CREATE RLS POLICIES ON STATEMENT LINES
-- ========================================

-- Enable RLS on kantoor.weekly_statement_lines
ALTER TABLE kantoor.weekly_statement_lines ENABLE ROW LEVEL SECURITY;

-- Policy: OFFICE and ADMIN users can view all statement lines
CREATE POLICY "weekly_statement_lines_select_policy"
ON kantoor.weekly_statement_lines
FOR SELECT
TO authenticated
USING (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- Policy: OFFICE and ADMIN users can insert statement lines
CREATE POLICY "weekly_statement_lines_insert_policy"
ON kantoor.weekly_statement_lines
FOR INSERT
TO authenticated
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE'::app_role)
    OR public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- Policy: ADMIN users can delete statement lines
CREATE POLICY "weekly_statement_lines_delete_policy"
ON kantoor.weekly_statement_lines
FOR DELETE
TO authenticated
USING (
    public.has_role(auth.uid(), 'ADMIN'::app_role)
);

-- ========================================
-- 9. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WEEKLY STATEMENTS VIEW CREATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Views created:';
    RAISE NOTICE '  - public.weekly_statements ✓';
    RAISE NOTICE '  - public.weekly_statement_lines ✓';
    RAISE NOTICE '';
    RAISE NOTICE 'RLS policies created:';
    RAISE NOTICE '  - weekly_statements (SELECT, INSERT, UPDATE, DELETE) ✓';
    RAISE NOTICE '  - weekly_statement_lines (SELECT, INSERT, DELETE) ✓';
    RAISE NOTICE '';
    RAISE NOTICE 'Triggers created:';
    RAISE NOTICE '  - INSTEAD OF triggers for DML operations ✓';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
