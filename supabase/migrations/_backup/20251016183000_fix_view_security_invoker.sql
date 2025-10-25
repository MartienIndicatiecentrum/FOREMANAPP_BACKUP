-- Fix work_orders view security settings
-- Change from security_invoker = true to security_invoker = false
-- This allows the view to run with owner permissions, bypassing RLS

-- ========================================
-- Recreate work_orders view without security_invoker
-- ========================================

DROP VIEW IF EXISTS public.work_orders CASCADE;

CREATE VIEW public.work_orders AS
SELECT
    wo.id,
    wo.work_order_number,
    wo.status,
    wo.weekly_statement_id,
    wo.project_id,
    wo.client_id,
    wo.total_costs,
    wo.btw_percentage,
    wo.btw_amount,
    wo.total_including_btw,
    wo.sent_at,
    wo.expiry_date,
    wo.approved_at,
    wo.rejected_at,
    wo.rejection_reason,
    wo.signature_url,
    wo.created_at,
    wo.updated_at
FROM kantoor.work_orders wo
WHERE
    -- Allow if user has a profile (office user)
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
    )
    OR
    -- Allow if user is a client portal user with access to this client
    EXISTS (
        SELECT 1
        FROM public.client_portal_users cpu
        JOIN public.client_access ca ON ca.client_portal_user_id = cpu.id
        WHERE cpu.auth_user_id = auth.uid()
        AND ca.client_id = wo.client_id
    );

-- Grant SELECT permission to authenticated users
GRANT SELECT ON public.work_orders TO authenticated;

-- DO NOT set security_invoker = true
-- This allows the view to run with owner permissions

-- ========================================
-- Recreate weekly_statements view similarly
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
    ws.created_at,
    ws.updated_at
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

-- DO NOT set security_invoker = true

-- ========================================
-- Verification
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VIEW SECURITY SETTINGS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Changes applied:';
    RAISE NOTICE '  - Removed security_invoker = true from work_orders view';
    RAISE NOTICE '  - Removed security_invoker = true from weekly_statements view';
    RAISE NOTICE '  - Views now run with owner permissions, bypassing RLS on internal tables';
    RAISE NOTICE '';
    RAISE NOTICE 'Office users can now access work_orders without permission errors';
    RAISE NOTICE '========================================';
END $$;
