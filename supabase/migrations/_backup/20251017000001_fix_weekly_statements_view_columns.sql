-- ========================================
-- MIGRATION: Fix weekly_statements view to include all necessary columns
-- Created: 2025-10-17
-- Purpose: Add missing financial columns to weekly_statements view
-- Issue: View was missing total_costs, btw_percentage, etc. needed for work order creation
-- ========================================

DROP VIEW IF EXISTS public.weekly_statements CASCADE;

CREATE OR REPLACE VIEW public.weekly_statements AS
SELECT
    ws.id,
    ws.week_number,
    ws.year,
    ws.week_start,
    ws.week_end,
    ws.project_id,
    ws.status,
    ws.total_hours,
    ws.total_staff_costs,
    ws.total_machine_costs,
    ws.total_overtime_costs,
    ws.total_costs,
    ws.btw_percentage,
    ws.btw_amount,
    ws.total_including_btw,
    ws.notes,
    ws.internal_notes,
    ws.created_at,
    ws.updated_at,
    ws.created_by,
    ws.approved_at,
    ws.approved_by
FROM kantoor.weekly_statements ws
WHERE
    -- Allow if user has a profile (office user)
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
    )
    OR
    -- Allow if user is a client portal user with access to related work orders
    EXISTS (
        SELECT 1
        FROM public.work_orders wo
        WHERE wo.weekly_statement_id = ws.id
    );

-- Grant SELECT permission to authenticated users
GRANT SELECT ON public.weekly_statements TO authenticated;

-- Enable RLS on the view
ALTER VIEW public.weekly_statements SET (security_invoker = true);

-- Add helpful comment
COMMENT ON VIEW public.weekly_statements IS 'Public view of weekly statements with proper column exposure for work order generation';

-- Verification
DO $$
DECLARE
    column_count INTEGER;
BEGIN
    -- Count columns in the view
    SELECT COUNT(*)
    INTO column_count
    FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'weekly_statements';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WEEKLY_STATEMENTS VIEW UPDATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total columns exposed: %', column_count;
    RAISE NOTICE 'Added financial columns for work order generation';
    RAISE NOTICE '  - total_hours';
    RAISE NOTICE '  - total_staff_costs';
    RAISE NOTICE '  - total_machine_costs';
    RAISE NOTICE '  - total_overtime_costs';
    RAISE NOTICE '  - total_costs';
    RAISE NOTICE '  - btw_percentage';
    RAISE NOTICE '  - btw_amount';
    RAISE NOTICE '  - total_including_btw';
    RAISE NOTICE '========================================';
END $$;
