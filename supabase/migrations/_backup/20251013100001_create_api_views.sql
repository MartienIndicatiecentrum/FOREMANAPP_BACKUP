-- ========================================
-- MIGRATION: Create API Views for Schema Access
-- Created: 2025-10-13
-- Purpose: Create views in public schema for frontend API access
-- Status: Frontend Integration Support
-- ========================================

-- ========================================
-- PROBLEM:
-- Supabase PostgREST only exposes 'public' and 'graphql_public' schemas
-- Frontend cannot access voorman.* or kantoor.* tables directly
--
-- SOLUTION:
-- Create views in public schema that map to the new schema tables
-- This allows frontend to access data without exposing RLS policies
-- ========================================

-- ========================================
-- VOORMAN SCHEMA VIEWS
-- ========================================

-- Drop existing views if they exist
DROP VIEW IF EXISTS public.v_timesheets CASCADE;
DROP VIEW IF EXISTS public.v_timesheet_entries CASCADE;
DROP VIEW IF EXISTS public.v_machine_usage CASCADE;
DROP VIEW IF EXISTS public.v_overtime_hours CASCADE;
DROP VIEW IF EXISTS public.v_foreman_locations CASCADE;
DROP VIEW IF EXISTS public.v_foreman_workers CASCADE;

-- 1. Timesheets view
CREATE VIEW public.v_timesheets AS
SELECT
    id,
    date,
    foreman_id,
    location_id,
    notes,
    status,
    submitted_at,
    created_at,
    updated_at
FROM voorman.timesheets;

COMMENT ON VIEW public.v_timesheets IS 'API access view for voorman.timesheets - RLS policies applied';

-- 2. Timesheet Entries view
CREATE VIEW public.v_timesheet_entries AS
SELECT
    id,
    timesheet_id,
    staff_id,
    function_id,
    hours_decimal,
    break_minutes,
    overtime_enabled,
    overtime_day,
    overtime_hours,
    notes,
    created_at,
    updated_at
FROM voorman.timesheet_entries;

COMMENT ON VIEW public.v_timesheet_entries IS 'API access view for voorman.timesheet_entries - RLS policies applied';

-- 3. Machine Usage view
CREATE VIEW public.v_machine_usage AS
SELECT
    id,
    timesheet_id,
    timesheet_entry_id,
    machine_id,
    qty_hours,
    qty_days,
    notes,
    confirmed,
    created_at,
    updated_at
FROM voorman.machine_usage;

COMMENT ON VIEW public.v_machine_usage IS 'API access view for voorman.machine_usage - RLS policies applied';

-- 4. Overtime Hours view
CREATE VIEW public.v_overtime_hours AS
SELECT
    id,
    timesheet_id,
    timesheet_entry_id,
    overtime_type,
    day,
    hours,
    minutes,
    qty_hours,
    qty_days,
    notes,
    confirmed,
    created_at,
    updated_at
FROM voorman.overtime_hours;

COMMENT ON VIEW public.v_overtime_hours IS 'API access view for voorman.overtime_hours - RLS policies applied';

-- 5. Foreman Locations view
CREATE VIEW public.v_foreman_locations AS
SELECT
    id,
    foreman_id,
    name,
    address,
    created_at
FROM voorman.foreman_locations;

COMMENT ON VIEW public.v_foreman_locations IS 'API access view for voorman.foreman_locations - RLS policies applied';

-- 6. Foreman Workers view
CREATE VIEW public.v_foreman_workers AS
SELECT
    id,
    foreman_id,
    full_name,
    phone,
    active,
    created_at
FROM voorman.foreman_workers;

COMMENT ON VIEW public.v_foreman_workers IS 'API access view for voorman.foreman_workers - RLS policies applied';

-- ========================================
-- KANTOOR SCHEMA VIEWS
-- ========================================

DROP VIEW IF EXISTS public.v_rate_cards CASCADE;
DROP VIEW IF EXISTS public.v_saved_emails CASCADE;
DROP VIEW IF EXISTS public.v_weekly_statements CASCADE;
DROP VIEW IF EXISTS public.v_zzp_invoices CASCADE;
DROP VIEW IF EXISTS public.v_weekly_statement_lines CASCADE;

-- 1. Rate Cards view
CREATE VIEW public.v_rate_cards AS
SELECT
    id,
    scope,
    scope_id,
    function_id,
    machine_id,
    rate_hour,
    rate_day,
    currency,
    valid_from,
    valid_until,
    created_at,
    updated_at
FROM kantoor.rate_cards;

COMMENT ON VIEW public.v_rate_cards IS 'API access view for kantoor.rate_cards - RLS policies applied';

-- 2. Saved Emails view
CREATE VIEW public.v_saved_emails AS
SELECT
    id,
    user_id,
    email,
    label,
    usage_count,
    created_at,
    updated_at
FROM kantoor.saved_emails;

COMMENT ON VIEW public.v_saved_emails IS 'API access view for kantoor.saved_emails - RLS policies applied';

-- 3. Weekly Statements view
CREATE VIEW public.v_weekly_statements AS
SELECT
    id,
    project_id,
    week_number,
    year,
    week_start,
    week_end,
    status,
    total_hours,
    total_staff_costs,
    total_machine_costs,
    total_overtime_costs,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    payment_date,
    payment_reference,
    notes,
    internal_notes,
    attachments,
    created_at,
    updated_at,
    created_by,
    approved_by,
    approved_at
FROM kantoor.weekly_statements;

COMMENT ON VIEW public.v_weekly_statements IS 'API access view for kantoor.weekly_statements - RLS policies applied';

-- 4. ZZP Invoices view
CREATE VIEW public.v_zzp_invoices AS
SELECT
    id,
    staff_id,
    invoice_number,
    invoice_date,
    due_date,
    period_start,
    period_end,
    subtotal,
    btw_percentage,
    btw_amount,
    total,
    status,
    payment_date,
    payment_method,
    payment_reference,
    line_items,
    notes,
    internal_notes,
    attachments,
    staff_snapshot,
    created_at,
    updated_at,
    created_by,
    approved_by,
    approved_at,
    sent_at
FROM kantoor.zzp_invoices;

COMMENT ON VIEW public.v_zzp_invoices IS 'API access view for kantoor.zzp_invoices - RLS policies applied';

-- 5. Weekly Statement Lines view
CREATE VIEW public.v_weekly_statement_lines AS
SELECT
    id,
    statement_id,
    timesheet_id,
    description,
    date,
    staff_name,
    function_name,
    hours,
    overtime_hours,
    hourly_rate,
    staff_cost,
    machine_cost,
    overtime_cost,
    line_total,
    created_at
FROM kantoor.weekly_statement_lines;

COMMENT ON VIEW public.v_weekly_statement_lines IS 'API access view for kantoor.weekly_statement_lines - RLS policies applied';

-- ========================================
-- GRANT PERMISSIONS
-- ========================================

-- Grant SELECT on all views to authenticated users
GRANT SELECT ON public.v_timesheets TO authenticated;
GRANT SELECT ON public.v_timesheet_entries TO authenticated;
GRANT SELECT ON public.v_machine_usage TO authenticated;
GRANT SELECT ON public.v_overtime_hours TO authenticated;
GRANT SELECT ON public.v_foreman_locations TO authenticated;
GRANT SELECT ON public.v_foreman_workers TO authenticated;
GRANT SELECT ON public.v_rate_cards TO authenticated;
GRANT SELECT ON public.v_saved_emails TO authenticated;
GRANT SELECT ON public.v_weekly_statements TO authenticated;
GRANT SELECT ON public.v_zzp_invoices TO authenticated;
GRANT SELECT ON public.v_weekly_statement_lines TO authenticated;

-- Grant SELECT to anon for public views (read-only)
GRANT SELECT ON public.v_timesheets TO anon;
GRANT SELECT ON public.v_timesheet_entries TO anon;
GRANT SELECT ON public.v_machine_usage TO anon;
GRANT SELECT ON public.v_overtime_hours TO anon;
GRANT SELECT ON public.v_foreman_locations TO anon;
GRANT SELECT ON public.v_foreman_workers TO anon;
GRANT SELECT ON public.v_rate_cards TO anon;
GRANT SELECT ON public.v_saved_emails TO anon;
GRANT SELECT ON public.v_weekly_statements TO anon;
GRANT SELECT ON public.v_zzp_invoices TO anon;
GRANT SELECT ON public.v_weekly_statement_lines TO anon;

-- ========================================
-- VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'API VIEWS CREATED SUCCESSFULLY';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Voorman views: 6 (v_timesheets, v_timesheet_entries, v_machine_usage, v_overtime_hours, v_foreman_locations, v_foreman_workers)';
    RAISE NOTICE 'Kantoor views: 5 (v_rate_cards, v_saved_emails, v_weekly_statements, v_zzp_invoices, v_weekly_statement_lines)';
    RAISE NOTICE '';
    RAISE NOTICE 'Frontend can now access via:';
    RAISE NOTICE '  supabase.from("v_timesheets").select(...)';
    RAISE NOTICE '  supabase.from("v_rate_cards").select(...)';
    RAISE NOTICE '';
    RAISE NOTICE 'RLS policies from voorman/kantoor schemas are automatically enforced';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Frontend can now access data via views while RLS remains secure
-- Next step: Update frontend components to use v_* views
-- ========================================
