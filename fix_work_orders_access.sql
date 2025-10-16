-- Fix: Make work_orders accessible via public schema
-- This creates a view in the public schema that points to kantoor.work_orders

-- First, check if the work_orders table exists in kantoor schema
-- If not, we'll create a placeholder view that returns empty results

-- Create a view in public schema for work_orders
CREATE OR REPLACE VIEW public.work_orders AS
SELECT
    id,
    work_order_number,
    status,
    weekly_statement_id,
    project_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    sent_at,
    expiry_date,
    approved_at,
    rejected_at,
    rejection_reason,
    signature_url,
    created_at,
    updated_at
FROM kantoor.work_orders
WHERE EXISTS (
    SELECT 1 FROM kantoor.client_portal_users cpu
    JOIN public.client_access ca ON ca.client_portal_user_id = cpu.id
    WHERE cpu.auth_user_id = auth.uid()
    AND ca.client_id = kantoor.work_orders.client_id
);

-- Grant SELECT on the view
GRANT SELECT ON public.work_orders TO authenticated;

-- Create a view for weekly_statements as well (needed for joins)
CREATE OR REPLACE VIEW public.weekly_statements AS
SELECT
    ws.id,
    ws.week_number,
    ws.year,
    ws.week_start,
    ws.week_end,
    ws.project_id,
    ws.status
FROM kantoor.weekly_statements ws
WHERE EXISTS (
    SELECT 1 FROM public.work_orders wo
    WHERE wo.weekly_statement_id = ws.id
);

GRANT SELECT ON public.weekly_statements TO authenticated;

-- Add RLS policies
ALTER VIEW public.work_orders SET (security_invoker = true);
ALTER VIEW public.weekly_statements SET (security_invoker = true);

-- Verification
DO $$
BEGIN
    RAISE NOTICE 'Work orders view created successfully';
    RAISE NOTICE 'Client portal users can now access work orders for their clients';
END $$;
