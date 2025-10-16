-- Create Client Portal Views for Work Orders
-- This migration creates views in the public schema that expose kantoor schema tables
-- with proper Row Level Security for client portal users

-- Drop existing views to avoid conflicts
DROP VIEW IF EXISTS public.work_orders CASCADE;
DROP VIEW IF EXISTS public.weekly_statements CASCADE;

-- ========================================
-- 1. CREATE WORK_ORDERS VIEW
-- ========================================

-- Create a view in public schema for work_orders that filters by client access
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
WHERE EXISTS (
    -- Check if the current user has access to this client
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
-- 2. CREATE WEEKLY_STATEMENTS VIEW
-- ========================================

-- Create a view for weekly_statements that are related to accessible work orders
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
WHERE EXISTS (
    -- Only show weekly statements that have associated work orders the user can access
    SELECT 1
    FROM public.work_orders wo
    WHERE wo.weekly_statement_id = ws.id
);

-- Grant SELECT permission to authenticated users
GRANT SELECT ON public.weekly_statements TO authenticated;

-- Enable RLS on the view
ALTER VIEW public.weekly_statements SET (security_invoker = true);

-- Note: projects and clients tables are already in public schema
-- No need to create views for them

-- ========================================
-- 5. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL VIEWS CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Created views:';
    RAISE NOTICE '  - public.work_orders (from kantoor.work_orders)';
    RAISE NOTICE '  - public.weekly_statements (from kantoor.weekly_statements)';
    RAISE NOTICE '';
    RAISE NOTICE 'Note: projects and clients tables are already in public schema';
    RAISE NOTICE 'All views include RLS filters for client access';
    RAISE NOTICE 'Client portal users can now access work orders';
    RAISE NOTICE '========================================';
END $$;
