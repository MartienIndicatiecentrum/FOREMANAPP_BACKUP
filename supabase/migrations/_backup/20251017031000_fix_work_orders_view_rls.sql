-- ========================================
-- MIGRATION: Fix Work Orders View RLS
-- Created: 2025-10-17
-- Purpose: Fix overly restrictive RLS that's hiding all work orders
-- Issue: View returns 0 records even though kantoor.work_orders has data
-- ========================================

-- ========================================
-- 1. CHECK has_role FUNCTION
-- ========================================

-- Verify has_role function exists and works
DO $$
DECLARE
    func_exists BOOLEAN;
    test_user_id UUID;
    has_office BOOLEAN;
BEGIN
    -- Check if function exists
    SELECT EXISTS (
        SELECT 1 FROM pg_proc
        WHERE proname = 'has_role'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) INTO func_exists;

    RAISE NOTICE 'has_role function exists: %', func_exists;

    -- Try to get a real user ID from user_roles table
    SELECT user_id INTO test_user_id
    FROM public.user_roles
    WHERE role = 'OFFICE'
    LIMIT 1;

    IF test_user_id IS NOT NULL THEN
        -- Test has_role function with actual user
        SELECT public.has_role(test_user_id, 'OFFICE') INTO has_office;
        RAISE NOTICE 'Test user % has OFFICE role: %', test_user_id, has_office;
    ELSE
        RAISE NOTICE 'No OFFICE users found in user_roles table';
    END IF;
END $$;

-- ========================================
-- 2. RECREATE WORK ORDERS VIEW WITH BETTER RLS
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
        -- Office users can see all work orders
        EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
            AND ur.role IN ('OFFICE', 'ADMIN')
        )
        OR
        -- Client portal users can see work orders for their clients
        EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
            WHERE cpu.auth_user_id = auth.uid()
            AND ca.client_id = wo.client_id
        )
    );

-- Grant permissions
GRANT SELECT ON public.work_orders TO authenticated;
GRANT UPDATE ON public.work_orders TO authenticated;
GRANT INSERT ON public.work_orders TO authenticated;

COMMENT ON VIEW public.work_orders IS 'Public view of work orders with improved RLS using EXISTS subqueries';

-- ========================================
-- 3. RECREATE UPDATE/INSERT RULES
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
-- 4. VERIFICATION
-- ========================================

DO $$
DECLARE
    wo_columns INTEGER;
    test_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO wo_columns
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'work_orders';

    SELECT COUNT(*) INTO test_count
    FROM kantoor.work_orders;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDERS VIEW RLS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'work_orders view: % columns', wo_columns;
    RAISE NOTICE 'Records in kantoor.work_orders: %', test_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Replaced has_role() with direct EXISTS queries';
    RAISE NOTICE '  ✓ Check auth.uid() IS NOT NULL before access';
    RAISE NOTICE '  ✓ Office users: direct user_roles table lookup';
    RAISE NOTICE '  ✓ Client users: via client_access table';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
