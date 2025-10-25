-- ========================================
-- MIGRATION: Fix Work Orders UPDATE RETURNING Support
-- Created: 2025-10-17
-- Purpose: Replace UPDATE/INSERT rules with INSTEAD OF triggers to support RETURNING
-- Issue: Rules don't properly handle RETURNING clauses that Supabase client adds
-- ========================================

-- ========================================
-- 1. DROP EXISTING RULES
-- ========================================

DROP RULE IF EXISTS work_orders_update ON public.work_orders;
DROP RULE IF EXISTS work_orders_insert ON public.work_orders;

-- ========================================
-- 2. CREATE INSTEAD OF UPDATE TRIGGER
-- ========================================

CREATE OR REPLACE FUNCTION public.work_orders_update_trigger()
RETURNS TRIGGER AS $$
BEGIN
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
  SELECT * INTO NEW
  FROM kantoor.work_orders
  WHERE id = OLD.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER work_orders_instead_of_update
  INSTEAD OF UPDATE ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_update_trigger();

-- ========================================
-- 3. CREATE INSTEAD OF INSERT TRIGGER
-- ========================================

CREATE OR REPLACE FUNCTION public.work_orders_insert_trigger()
RETURNS TRIGGER AS $$
DECLARE
  inserted_id UUID;
BEGIN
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
  SELECT * INTO NEW
  FROM kantoor.work_orders
  WHERE id = inserted_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER work_orders_instead_of_insert
  INSTEAD OF INSERT ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.work_orders_insert_trigger();

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'WORK ORDERS UPDATE RETURNING FIXED';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Changes:';
  RAISE NOTICE '  ✓ Replaced UPDATE rule with INSTEAD OF UPDATE trigger';
  RAISE NOTICE '  ✓ Replaced INSERT rule with INSTEAD OF INSERT trigger';
  RAISE NOTICE '  ✓ Triggers properly support RETURNING clause';
  RAISE NOTICE '  ✓ UPDATE queries from Supabase client will now work';
  RAISE NOTICE '';
  RAISE NOTICE 'Test with:';
  RAISE NOTICE '  UPDATE public.work_orders';
  RAISE NOTICE '  SET status = ''SENT'', sent_at = NOW()';
  RAISE NOTICE '  WHERE id = ''...'';';
  RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
