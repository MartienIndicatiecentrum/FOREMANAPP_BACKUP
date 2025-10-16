-- ========================================
-- MIGRATION: Add ZZP Billing and Reports
-- Created: 2025-01-14
-- Purpose: Add views and functions for ZZP billing and reporting
-- Description:
--   - Creates view for ZZP hours overview per project/week
--   - Creates function to calculate costs with ZZP rates
--   - Creates view for timesheet costs breakdown
-- ========================================

-- ========================================
-- 1. CREATE VIEW: ZZP HOURS OVERVIEW
-- ========================================

-- View to see ZZP vs Regular hours per project/week
CREATE OR REPLACE VIEW kantoor.v_zzp_hours_overview AS
SELECT
    t.id as timesheet_id,
    t.date,
    EXTRACT(YEAR FROM t.date) as year,
    EXTRACT(WEEK FROM t.date) as week_number,
    l.name as location_name,
    p.name as project_name,
    c.name as client_name,

    -- Staff totals
    COUNT(DISTINCT te.staff_id) as total_staff,
    COUNT(DISTINCT CASE WHEN te.zzp = true THEN te.staff_id END) as zzp_staff_count,
    COUNT(DISTINCT CASE WHEN te.zzp = false THEN te.staff_id END) as regular_staff_count,

    -- Hours breakdown
    SUM(CASE WHEN te.zzp = true THEN te.hours_decimal ELSE 0 END) as zzp_hours,
    SUM(CASE WHEN te.zzp = false THEN te.hours_decimal ELSE 0 END) as regular_hours,
    SUM(te.hours_decimal) as total_hours,

    -- Percentages
    ROUND(
        (SUM(CASE WHEN te.zzp = true THEN te.hours_decimal ELSE 0 END) /
         NULLIF(SUM(te.hours_decimal), 0) * 100),
        2
    ) as zzp_percentage

FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.clients c ON p.client_id = c.id
JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
GROUP BY t.id, t.date, l.name, p.name, c.name
ORDER BY t.date DESC;

COMMENT ON VIEW kantoor.v_zzp_hours_overview IS
'Overview of ZZP vs Regular hours per timesheet with breakdowns and percentages';

-- ========================================
-- 2. CREATE FUNCTION: CALCULATE ENTRY COST
-- ========================================

-- Function to calculate the cost of a timesheet entry including ZZP rates
CREATE OR REPLACE FUNCTION kantoor.calculate_entry_cost(
    p_entry_id UUID
)
RETURNS TABLE (
    entry_id UUID,
    staff_name TEXT,
    function_name TEXT,
    is_zzp BOOLEAN,
    hours NUMERIC,
    hourly_rate NUMERIC,
    regular_cost NUMERIC,
    overtime_hours NUMERIC,
    overtime_cost NUMERIC,
    total_cost NUMERIC
) AS $$
DECLARE
    v_entry RECORD;
    v_rate NUMERIC;
    v_overtime_total NUMERIC;
    v_overtime_hours_total NUMERIC;
BEGIN
    -- Get entry details
    SELECT
        te.id,
        s.full_name as staff_name,
        f.label as function_name,
        te.zzp,
        te.hours_decimal,
        te.function_id,
        t.location_id
    INTO v_entry
    FROM voorman.timesheet_entries te
    JOIN public.staff s ON te.staff_id = s.id
    JOIN public.functions f ON te.function_id = f.id
    JOIN voorman.timesheets t ON te.timesheet_id = t.id
    WHERE te.id = p_entry_id;

    -- Get the applicable rate based on ZZP status
    v_rate := kantoor.get_hourly_rate(
        v_entry.function_id,
        v_entry.zzp,
        'GLOBAL',
        NULL
    );

    -- Calculate overtime if exists
    SELECT
        COALESCE(SUM(oh.hours + (oh.minutes / 60.0)), 0),
        COALESCE(SUM((oh.hours + (oh.minutes / 60.0)) * v_rate * 1.25), 0)
    INTO v_overtime_hours_total, v_overtime_total
    FROM voorman.overtime_hours oh
    WHERE oh.timesheet_entry_id = p_entry_id;

    -- Return calculated costs
    RETURN QUERY
    SELECT
        v_entry.id,
        v_entry.staff_name,
        v_entry.function_name,
        v_entry.zzp,
        v_entry.hours_decimal,
        v_rate,
        v_entry.hours_decimal * v_rate as regular_cost,
        v_overtime_hours_total,
        v_overtime_total,
        (v_entry.hours_decimal * v_rate) + v_overtime_total as total_cost;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION kantoor.calculate_entry_cost IS
'Calculate the total cost of a timesheet entry including regular hours, overtime, and ZZP rates';

-- ========================================
-- 3. CREATE VIEW: TIMESHEET COSTS BREAKDOWN
-- ========================================

-- View showing cost breakdown per timesheet with ZZP distinction
CREATE OR REPLACE VIEW kantoor.v_timesheet_costs AS
SELECT
    t.id as timesheet_id,
    t.date,
    t.status,
    l.name as location_name,
    p.name as project_name,
    c.name as client_name,

    -- Regular staff costs
    SUM(CASE
        WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
        ELSE 0
    END) as regular_staff_cost,

    -- ZZP staff costs
    SUM(CASE
        WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
        ELSE 0
    END) as zzp_staff_cost,

    -- Total staff costs
    SUM(CASE
        WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
        WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
        ELSE 0
    END) as total_staff_cost,

    -- Machine costs (if any)
    COALESCE(SUM(
        CASE
            WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
            WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
            ELSE 0
        END
    ), 0) as machine_cost,

    -- Grand total
    SUM(CASE
        WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
        WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
        ELSE 0
    END) + COALESCE(SUM(
        CASE
            WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
            WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
            ELSE 0
        END
    ), 0) as total_cost

FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.clients c ON p.client_id = c.id
JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN kantoor.rate_cards rc ON te.function_id = rc.function_id
    AND rc.is_zzp_rate = false
    AND rc.scope = 'GLOBAL'
    AND (rc.valid_from IS NULL OR rc.valid_from <= t.date)
    AND (rc.valid_until IS NULL OR rc.valid_until >= t.date)
LEFT JOIN kantoor.rate_cards rc_zzp ON te.function_id = rc_zzp.function_id
    AND rc_zzp.is_zzp_rate = true
    AND rc_zzp.scope = 'GLOBAL'
    AND (rc_zzp.valid_from IS NULL OR rc_zzp.valid_from <= t.date)
    AND (rc_zzp.valid_until IS NULL OR rc_zzp.valid_until >= t.date)
LEFT JOIN voorman.machine_usage mu ON t.id = mu.timesheet_id
LEFT JOIN kantoor.rate_cards mc ON mu.machine_id = mc.machine_id
    AND mc.scope = 'GLOBAL'
    AND (mc.valid_from IS NULL OR mc.valid_from <= t.date)
    AND (mc.valid_until IS NULL OR mc.valid_until >= t.date)
GROUP BY t.id, t.date, t.status, l.name, p.name, c.name
ORDER BY t.date DESC;

COMMENT ON VIEW kantoor.v_timesheet_costs IS
'Cost breakdown per timesheet with separate ZZP and regular staff costs';

-- ========================================
-- 4. CREATE VIEW: WEEKLY COST SUMMARY
-- ========================================

-- View for weekly cost summaries grouped by project
CREATE OR REPLACE VIEW kantoor.v_weekly_cost_summary AS
SELECT
    EXTRACT(YEAR FROM t.date) as year,
    EXTRACT(WEEK FROM t.date) as week_number,
    DATE_TRUNC('week', t.date)::DATE as week_start,
    p.id as project_id,
    p.name as project_name,
    c.name as client_name,

    -- Hours
    SUM(CASE WHEN te.zzp = false THEN te.hours_decimal ELSE 0 END) as regular_hours,
    SUM(CASE WHEN te.zzp = true THEN te.hours_decimal ELSE 0 END) as zzp_hours,
    SUM(te.hours_decimal) as total_hours,

    -- Costs
    SUM(CASE
        WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
        ELSE 0
    END) as regular_cost,
    SUM(CASE
        WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
        ELSE 0
    END) as zzp_cost,
    SUM(CASE
        WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
        WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
        ELSE 0
    END) as total_staff_cost

FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.clients c ON p.client_id = c.id
JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN kantoor.rate_cards rc ON te.function_id = rc.function_id
    AND rc.is_zzp_rate = false
    AND rc.scope = 'GLOBAL'
LEFT JOIN kantoor.rate_cards rc_zzp ON te.function_id = rc_zzp.function_id
    AND rc_zzp.is_zzp_rate = true
    AND rc_zzp.scope = 'GLOBAL'
WHERE t.status = 'SUBMITTED'
GROUP BY
    EXTRACT(YEAR FROM t.date),
    EXTRACT(WEEK FROM t.date),
    DATE_TRUNC('week', t.date),
    p.id, p.name, c.name
ORDER BY year DESC, week_number DESC;

COMMENT ON VIEW kantoor.v_weekly_cost_summary IS
'Weekly cost summary grouped by project with ZZP vs regular breakdown';

-- ========================================
-- 5. CREATE FUNCTION: GET PROJECT COSTS
-- ========================================

-- Function to get total costs for a project in a date range
CREATE OR REPLACE FUNCTION kantoor.get_project_costs(
    p_project_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS TABLE (
    project_name TEXT,
    total_hours NUMERIC,
    regular_hours NUMERIC,
    zzp_hours NUMERIC,
    regular_cost NUMERIC,
    zzp_cost NUMERIC,
    machine_cost NUMERIC,
    total_cost NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.name,
        SUM(te.hours_decimal),
        SUM(CASE WHEN te.zzp = false THEN te.hours_decimal ELSE 0 END),
        SUM(CASE WHEN te.zzp = true THEN te.hours_decimal ELSE 0 END),
        SUM(CASE
            WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
            ELSE 0
        END),
        SUM(CASE
            WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
            ELSE 0
        END),
        COALESCE(SUM(
            CASE
                WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
                WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
                ELSE 0
            END
        ), 0),
        SUM(CASE
            WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
            WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
            ELSE 0
        END) + COALESCE(SUM(
            CASE
                WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
                WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
                ELSE 0
            END
        ), 0)
    FROM public.projects p
    JOIN public.locations l ON p.id = l.project_id
    JOIN voorman.timesheets t ON l.id = t.location_id
    JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
    LEFT JOIN kantoor.rate_cards rc ON te.function_id = rc.function_id
        AND rc.is_zzp_rate = false
        AND rc.scope = 'GLOBAL'
    LEFT JOIN kantoor.rate_cards rc_zzp ON te.function_id = rc_zzp.function_id
        AND rc_zzp.is_zzp_rate = true
        AND rc_zzp.scope = 'GLOBAL'
    LEFT JOIN voorman.machine_usage mu ON t.id = mu.timesheet_id
    LEFT JOIN kantoor.rate_cards mc ON mu.machine_id = mc.machine_id
        AND mc.scope = 'GLOBAL'
    WHERE p.id = p_project_id
        AND t.date BETWEEN p_start_date AND p_end_date
        AND t.status = 'SUBMITTED'
    GROUP BY p.name;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION kantoor.get_project_costs IS
'Get total costs for a project in a date range with ZZP breakdown';

-- ========================================
-- 6. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP BILLING AND REPORTS MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Views created:';
    RAISE NOTICE '  kantoor.v_zzp_hours_overview';
    RAISE NOTICE '  kantoor.v_timesheet_costs';
    RAISE NOTICE '  kantoor.v_weekly_cost_summary';
    RAISE NOTICE '';
    RAISE NOTICE 'Functions created:';
    RAISE NOTICE '  kantoor.calculate_entry_cost()';
    RAISE NOTICE '  kantoor.get_project_costs()';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Run: supabase db push
-- 2. Test views: SELECT * FROM kantoor.v_zzp_hours_overview;
-- 3. Create admin UI for rate management
-- 4. Create ZZP hours report component
-- ========================================
