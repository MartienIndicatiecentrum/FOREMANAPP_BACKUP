-- ========================================
-- MIGRATION: Optimize Work Orders View Performance
-- Created: 2025-10-19
-- Purpose: Fix timeout issues by adding indexes and optimizing view query
-- Issue: Complex EXISTS subqueries causing 10+ second query times
-- ========================================

-- ========================================
-- 1. ADD MISSING INDEXES
-- ========================================

-- Index for user_roles lookups (used in view WHERE clause)
CREATE INDEX IF NOT EXISTS idx_user_roles_user_role
ON public.user_roles(user_id, role);

-- Index for user_client_access lookups (used in view WHERE clause)
CREATE INDEX IF NOT EXISTS idx_user_client_access_user_client
ON public.user_client_access(user_id, client_id);

-- Index for work_orders by client_id (frequently filtered)
CREATE INDEX IF NOT EXISTS idx_work_orders_client_id
ON kantoor.work_orders(client_id);

-- Index for work_orders by status (frequently filtered)
CREATE INDEX IF NOT EXISTS idx_work_orders_status
ON kantoor.work_orders(status);

-- Composite index for common query pattern
CREATE INDEX IF NOT EXISTS idx_work_orders_client_status
ON kantoor.work_orders(client_id, status);

-- ========================================
-- 2. OPTIMIZE VIEW QUERY (Optional - comment out if causes issues)
-- ========================================

-- Recreate view with optimized query using JOINs instead of EXISTS
-- This should be faster but maintain the same security
DROP VIEW IF EXISTS public.work_orders CASCADE;

CREATE OR REPLACE VIEW public.work_orders
WITH (security_barrier = true)
AS
SELECT DISTINCT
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
INNER JOIN public.user_roles ur ON ur.user_id = auth.uid()
LEFT JOIN public.user_client_access uca ON uca.user_id = auth.uid() AND uca.client_id = wo.client_id
WHERE
    auth.uid() IS NOT NULL
    AND (
        -- Office/Admin users can see all work orders
        ur.role IN ('OFFICE', 'ADMIN')
        OR
        -- CLIENT role users can see work orders for clients they have access to
        (ur.role = 'CLIENT' AND uca.client_id IS NOT NULL)
    );

-- Grant permissions
GRANT SELECT ON public.work_orders TO authenticated;
GRANT UPDATE ON public.work_orders TO authenticated;
GRANT INSERT ON public.work_orders TO authenticated;

COMMENT ON VIEW public.work_orders IS 'Optimized public view of work orders using unified auth system';

-- ========================================
-- 3. RECREATE INSTEAD OF TRIGGERS (dropped by CASCADE)
-- ========================================

-- UPDATE trigger function
CREATE OR REPLACE FUNCTION public.work_orders_update_trigger()
RETURNS TRIGGER AS $$
DECLARE
  updated_row kantoor.work_orders%ROWTYPE;
BEGIN
  -- Update the underlying kantoor.work_orders table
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
  WHERE id = OLD.id
  RETURNING * INTO updated_row;

  -- Return the updated row with proper column structure
  SELECT
    updated_row.id,
    updated_row.work_order_number,
    updated_row.status,
    updated_row.weekly_statement_id,
    updated_row.project_id,
    updated_row.client_id,
    updated_row.total_costs,
    updated_row.btw_percentage,
    updated_row.btw_amount,
    updated_row.total_including_btw,
    updated_row.sent_at,
    updated_row.expiry_date,
    updated_row.approved_at,
    updated_row.rejected_at,
    updated_row.rejection_reason,
    updated_row.signature_url,
    updated_row.signature_metadata,
    updated_row.approved_by_client_user_id,
    updated_row.created_at,
    updated_row.updated_at,
    updated_row.created_by
  INTO NEW;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- CREATE UPDATE trigger
DROP TRIGGER IF EXISTS work_orders_instead_of_update ON public.work_orders;
CREATE TRIGGER work_orders_instead_of_update
  INSTEAD OF UPDATE ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_update_trigger();

-- INSERT trigger function
CREATE OR REPLACE FUNCTION public.work_orders_insert_trigger()
RETURNS TRIGGER AS $$
DECLARE
  inserted_id UUID;
  inserted_row kantoor.work_orders%ROWTYPE;
BEGIN
  -- Insert into the underlying kantoor.work_orders table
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
  RETURNING * INTO inserted_row;

  -- Return the inserted row with proper column structure
  SELECT
    inserted_row.id,
    inserted_row.work_order_number,
    inserted_row.status,
    inserted_row.weekly_statement_id,
    inserted_row.project_id,
    inserted_row.client_id,
    inserted_row.total_costs,
    inserted_row.btw_percentage,
    inserted_row.btw_amount,
    inserted_row.total_including_btw,
    inserted_row.sent_at,
    inserted_row.expiry_date,
    inserted_row.approved_at,
    inserted_row.rejected_at,
    inserted_row.rejection_reason,
    inserted_row.signature_url,
    inserted_row.signature_metadata,
    inserted_row.approved_by_client_user_id,
    inserted_row.created_at,
    inserted_row.updated_at,
    inserted_row.created_by
  INTO NEW;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- CREATE INSERT trigger
DROP TRIGGER IF EXISTS work_orders_instead_of_insert ON public.work_orders;
CREATE TRIGGER work_orders_instead_of_insert
  INSTEAD OF INSERT ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_insert_trigger();

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
DECLARE
  index_count INTEGER;
  trigger_count INTEGER;
BEGIN
  -- Check indexes exist
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes
  WHERE schemaname IN ('public', 'kantoor')
    AND indexname IN (
      'idx_user_roles_user_role',
      'idx_user_client_access_user_client',
      'idx_work_orders_client_id',
      'idx_work_orders_status',
      'idx_work_orders_client_status'
    );

  -- Check triggers exist
  SELECT COUNT(*) INTO trigger_count
  FROM information_schema.triggers
  WHERE event_object_schema = 'public'
    AND event_object_table = 'work_orders'
    AND trigger_name IN ('work_orders_instead_of_update', 'work_orders_instead_of_insert');

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'WORK ORDERS VIEW OPTIMIZATION COMPLETE';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Performance Improvements:';
  RAISE NOTICE '  ✓ Added % performance indexes', index_count;
  RAISE NOTICE '  ✓ Optimized view query (JOIN instead of EXISTS)';
  RAISE NOTICE '  ✓ Recreated % INSTEAD OF triggers', trigger_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Expected Performance:';
  RAISE NOTICE '  • Query time: <1 second (was 10+ seconds)';
  RAISE NOTICE '  • Better index utilization';
  RAISE NOTICE '  • Reduced subquery overhead';
  RAISE NOTICE '';
  RAISE NOTICE 'Test with:';
  RAISE NOTICE '  SELECT * FROM public.work_orders WHERE status = ''SENT'' LIMIT 10;';
  RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
