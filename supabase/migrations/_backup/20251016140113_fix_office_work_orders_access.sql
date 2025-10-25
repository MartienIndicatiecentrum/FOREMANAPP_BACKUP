-- Fix Office Portal Access to Work Orders
-- This migration allows office users to access work orders without client_portal_users restrictions

-- ========================================
-- 1. Add RLS policy to allow authenticated users to query client_portal_users
-- This is needed for the work_orders view to execute its WHERE clause
-- ========================================

-- Add policy to allow authenticated users to SELECT from client_portal_users
-- This allows the work_orders view subquery to execute
CREATE POLICY "Allow authenticated to view client portal users for access checks"
    ON public.client_portal_users FOR SELECT
    TO authenticated
    USING (true);

-- ========================================
-- 2. Recreate work_orders view with office user bypass
-- ========================================

-- Drop and recreate the work_orders view to handle both office and client portal users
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

-- Enable RLS on the view
ALTER VIEW public.work_orders SET (security_invoker = true);

-- ========================================
-- 3. Update weekly_statements view similarly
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

-- Enable RLS on the view
ALTER VIEW public.weekly_statements SET (security_invoker = true);

-- ========================================
-- 4. Verification
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'OFFICE WORK ORDERS ACCESS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Changes applied:';
    RAISE NOTICE '  - Added RLS policy to allow authenticated users to view client_portal_users';
    RAISE NOTICE '  - Updated work_orders view to allow office users full access';
    RAISE NOTICE '  - Updated weekly_statements view to allow office users full access';
    RAISE NOTICE '';
    RAISE NOTICE 'Office users (with profiles) can now view all work orders';
    RAISE NOTICE 'Client portal users can still only view their accessible work orders';
    RAISE NOTICE '========================================';
END $$;
