-- ========================================
-- MIGRATION: Fix Work Orders UPDATE RETURNING - Final Fix
-- Created: 2025-10-19
-- Purpose: Replace RULES with INSTEAD OF TRIGGERS to support RETURNING clause
-- Issue: PostgreSQL RULES don't support UPDATE...RETURNING used by Supabase client
-- Solution: INSTEAD OF TRIGGERS properly handle RETURNING clauses
-- ========================================

-- ========================================
-- 1. DROP EXISTING RULES
-- ========================================

DROP RULE IF EXISTS work_orders_update ON public.work_orders;
DROP RULE IF EXISTS work_orders_insert ON public.work_orders;

-- ========================================
-- 2. CREATE INSTEAD OF UPDATE TRIGGER FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION public.work_orders_update_trigger()
RETURNS TRIGGER AS $$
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
  WHERE id = OLD.id;

  -- Return the updated row from the underlying table
  -- This ensures RETURNING clause gets the correct data
  SELECT * INTO NEW
  FROM kantoor.work_orders
  WHERE id = OLD.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.work_orders_update_trigger() IS 'INSTEAD OF UPDATE trigger for work_orders view - supports RETURNING clause';

-- ========================================
-- 3. CREATE INSTEAD OF UPDATE TRIGGER
-- ========================================

DROP TRIGGER IF EXISTS work_orders_instead_of_update ON public.work_orders;

CREATE TRIGGER work_orders_instead_of_update
  INSTEAD OF UPDATE ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_update_trigger();

-- ========================================
-- 4. CREATE INSTEAD OF INSERT TRIGGER FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION public.work_orders_insert_trigger()
RETURNS TRIGGER AS $$
DECLARE
  inserted_id UUID;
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
  RETURNING id INTO inserted_id;

  -- Return the inserted row from the underlying table
  -- This ensures RETURNING clause gets the correct data
  SELECT * INTO NEW
  FROM kantoor.work_orders
  WHERE id = inserted_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.work_orders_insert_trigger() IS 'INSTEAD OF INSERT trigger for work_orders view - supports RETURNING clause';

-- ========================================
-- 5. CREATE INSTEAD OF INSERT TRIGGER
-- ========================================

DROP TRIGGER IF EXISTS work_orders_instead_of_insert ON public.work_orders;

CREATE TRIGGER work_orders_instead_of_insert
  INSTEAD OF INSERT ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_insert_trigger();

-- ========================================
-- 6. GRANT PERMISSIONS
-- ========================================

-- Ensure authenticated users can update and insert
GRANT UPDATE ON public.work_orders TO authenticated;
GRANT INSERT ON public.work_orders TO authenticated;

-- ========================================
-- 7. VERIFICATION
-- ========================================

DO $$
DECLARE
  trigger_count INTEGER;
  rule_count INTEGER;
  view_exists BOOLEAN;
BEGIN
  -- Check triggers exist
  SELECT COUNT(*) INTO trigger_count
  FROM information_schema.triggers
  WHERE event_object_schema = 'public'
    AND event_object_table = 'work_orders'
    AND trigger_name IN ('work_orders_instead_of_update', 'work_orders_instead_of_insert');

  -- Check no rules exist
  SELECT COUNT(*) INTO rule_count
  FROM pg_rules
  WHERE schemaname = 'public'
    AND tablename = 'work_orders'
    AND rulename IN ('work_orders_update', 'work_orders_insert');

  -- Check view exists
  SELECT EXISTS (
    SELECT 1 FROM information_schema.views
    WHERE table_schema = 'public' AND table_name = 'work_orders'
  ) INTO view_exists;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'WORK ORDERS UPDATE RETURNING - FINAL FIX';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Verification Results:';
  RAISE NOTICE '  • View exists: %', view_exists;
  RAISE NOTICE '  • INSTEAD OF triggers created: %', trigger_count;
  RAISE NOTICE '  • Old RULES remaining: %', rule_count;
  RAISE NOTICE '';

  IF trigger_count = 2 AND rule_count = 0 THEN
    RAISE NOTICE '✓ SUCCESS: Migration completed successfully';
    RAISE NOTICE '';
    RAISE NOTICE 'Changes Applied:';
    RAISE NOTICE '  ✓ Dropped work_orders_update RULE';
    RAISE NOTICE '  ✓ Dropped work_orders_insert RULE';
    RAISE NOTICE '  ✓ Created work_orders_instead_of_update TRIGGER';
    RAISE NOTICE '  ✓ Created work_orders_instead_of_insert TRIGGER';
    RAISE NOTICE '  ✓ Both triggers support RETURNING clause';
    RAISE NOTICE '  ✓ Supabase client UPDATE queries will now work';
    RAISE NOTICE '';
    RAISE NOTICE 'Test with:';
    RAISE NOTICE '  UPDATE public.work_orders';
    RAISE NOTICE '  SET status = ''SENT'', sent_at = NOW()';
    RAISE NOTICE '  WHERE id = ''<uuid>''';
    RAISE NOTICE '  RETURNING *;';
  ELSE
    RAISE WARNING '⚠ ISSUE: Expected 2 triggers and 0 rules, got % triggers and % rules', trigger_count, rule_count;
  END IF;

  RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
