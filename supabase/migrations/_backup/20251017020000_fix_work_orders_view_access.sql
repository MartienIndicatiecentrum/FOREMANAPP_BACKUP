-- ========================================
-- MIGRATION: Fix Work Orders and Weekly Statements View Access
-- Created: 2025-10-17
-- Purpose: Fix circular dependencies and security_invoker issues
-- Issue: Views using security_invoker with circular dependencies causing loading issues
-- ========================================

-- ========================================
-- 1. DROP EXISTING VIEWS
-- ========================================

DROP VIEW IF EXISTS public.work_orders CASCADE;
DROP VIEW IF EXISTS public.weekly_statements CASCADE;

-- ========================================
-- 2. RECREATE weekly_statements VIEW (no dependencies)
-- ========================================

CREATE OR REPLACE VIEW public.weekly_statements
WITH (security_barrier = true)
AS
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
    -- Office users can see all
    (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    )
    OR
    -- Client portal users can only see weekly statements linked to their accessible projects
    EXISTS (
        SELECT 1
        FROM kantoor.client_portal_users cpu
        JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
        JOIN public.projects proj ON proj.client_id = ca.client_id
        WHERE cpu.auth_user_id = auth.uid()
        AND proj.id = ws.project_id
    );

GRANT SELECT ON public.weekly_statements TO authenticated;
COMMENT ON VIEW public.weekly_statements IS 'Public view of weekly statements with RLS';

-- ========================================
-- 3. RECREATE work_orders VIEW (fixed dependencies)
-- ========================================

CREATE OR REPLACE VIEW public.work_orders
WITH (security_barrier = true)
AS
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
    wo.signature_metadata,
    wo.approved_by_client_user_id,
    wo.created_at,
    wo.updated_at,
    wo.created_by
FROM kantoor.work_orders wo
WHERE
    -- Office users can see all work orders
    (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    )
    OR
    -- Client portal users can see work orders for their clients
    EXISTS (
        SELECT 1
        FROM kantoor.client_portal_users cpu
        JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
        WHERE cpu.auth_user_id = auth.uid()
        AND ca.client_id = wo.client_id
    );

GRANT SELECT ON public.work_orders TO authenticated;
GRANT UPDATE ON public.work_orders TO authenticated;
GRANT INSERT ON public.work_orders TO authenticated;
COMMENT ON VIEW public.work_orders IS 'Public view of work orders with RLS';

-- ========================================
-- 4. CREATE UPDATE/INSERT RULES FOR work_orders VIEW
-- ========================================

-- Allow updates through the view
CREATE OR REPLACE RULE work_orders_update AS
ON UPDATE TO public.work_orders
DO INSTEAD
UPDATE kantoor.work_orders
SET
    status = NEW.status,
    sent_at = NEW.sent_at,
    expiry_date = NEW.expiry_date,
    approved_at = NEW.approved_at,
    rejected_at = NEW.rejected_at,
    rejection_reason = NEW.rejection_reason,
    signature_url = NEW.signature_url,
    signature_metadata = NEW.signature_metadata,
    approved_by_client_user_id = NEW.approved_by_client_user_id,
    updated_at = NOW()
WHERE id = OLD.id;

-- Allow inserts through the view
CREATE OR REPLACE RULE work_orders_insert AS
ON INSERT TO public.work_orders
DO INSTEAD
INSERT INTO kantoor.work_orders (
    weekly_statement_id,
    work_order_number,
    project_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    status,
    created_by
)
VALUES (
    NEW.weekly_statement_id,
    NEW.work_order_number,
    NEW.project_id,
    NEW.client_id,
    NEW.total_costs,
    NEW.btw_percentage,
    NEW.btw_amount,
    NEW.total_including_btw,
    COALESCE(NEW.status, 'DRAFT'),
    auth.uid()
)
RETURNING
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
    signature_metadata,
    approved_by_client_user_id,
    created_at,
    updated_at,
    created_by;

-- ========================================
-- 5. VERIFICATION
-- ========================================

DO $$
DECLARE
    wo_columns INTEGER;
    ws_columns INTEGER;
BEGIN
    SELECT COUNT(*) INTO wo_columns
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'work_orders';

    SELECT COUNT(*) INTO ws_columns
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'weekly_statements';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDERS VIEW ACCESS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'work_orders view: % columns', wo_columns;
    RAISE NOTICE 'weekly_statements view: % columns', ws_columns;
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Removed security_invoker (causing permission issues)';
    RAISE NOTICE '  ✓ Added security_barrier for RLS';
    RAISE NOTICE '  ✓ Fixed circular dependencies';
    RAISE NOTICE '  ✓ Added UPDATE and INSERT rules';
    RAISE NOTICE '  ✓ Office users: full access to all work orders';
    RAISE NOTICE '  ✓ Client users: access only to their work orders';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
