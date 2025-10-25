-- ========================================
-- MIGRATION: Fix Work Orders View for Unified Auth
-- Created: 2025-10-18
-- Purpose: Update work_orders view to use new unified auth system
-- ========================================

-- ========================================
-- UPDATE WORK ORDERS VIEW TO USE UNIFIED AUTH
-- ========================================

DROP VIEW IF EXISTS public.work_orders CASCADE;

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
    -- For authenticated users, check if they have access
    auth.uid() IS NOT NULL
    AND
    (
        -- Office/Admin users can see all work orders
        EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
            AND ur.role IN ('OFFICE', 'ADMIN')
        )
        OR
        -- CLIENT role users can see work orders for clients they have access to
        (
            EXISTS (
                SELECT 1 FROM public.user_roles ur
                WHERE ur.user_id = auth.uid()
                AND ur.role = 'CLIENT'
            )
            AND
            EXISTS (
                SELECT 1
                FROM public.user_client_access uca
                WHERE uca.user_id = auth.uid()
                AND uca.client_id = wo.client_id
            )
        )
    );

-- Grant permissions
GRANT SELECT ON public.work_orders TO authenticated;
GRANT UPDATE ON public.work_orders TO authenticated;
GRANT INSERT ON public.work_orders TO authenticated;

COMMENT ON VIEW public.work_orders IS 'Public view of work orders using unified auth system (user_client_access)';

-- ========================================
-- RECREATE UPDATE/INSERT RULES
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
-- VERIFICATION
-- ========================================

DO $$
DECLARE
    wo_view_exists BOOLEAN;
    client_role_count INTEGER;
    client_access_count INTEGER;
BEGIN
    -- Check view exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public' AND table_name = 'work_orders'
    ) INTO wo_view_exists;

    -- Check CLIENT roles
    SELECT COUNT(*) INTO client_role_count
    FROM public.user_roles
    WHERE role = 'CLIENT';

    -- Check client access records
    SELECT COUNT(*) INTO client_access_count
    FROM public.user_client_access;

    RAISE NOTICE '========================================';
    RAISE NOTICE 'Work Orders View Updated for Unified Auth';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'View exists: %', wo_view_exists;
    RAISE NOTICE 'CLIENT role users: %', client_role_count;
    RAISE NOTICE 'Client access records: %', client_access_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Replaced client_portal_users/client_access references';
    RAISE NOTICE '  ✓ Now uses user_roles + user_client_access tables';
    RAISE NOTICE '  ✓ CLIENT role check added';
    RAISE NOTICE '  ✓ Security barrier maintained';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
