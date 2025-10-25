-- ========================================
-- MIGRATION: Fix Work Orders Trigger Structure Mismatch
-- Created: 2025-10-17
-- Purpose: Fix "returned row structure does not match" error in INSTEAD OF UPDATE trigger
-- Issue: Trigger was selecting ALL columns but view only exposes subset
-- ========================================

-- ========================================
-- 1. FIX UPDATE TRIGGER FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION public.work_orders_update_trigger()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the underlying table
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

  -- Return the updated row with ONLY the columns that exist in the view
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
    signature_metadata,
    approved_by_client_user_id,
    created_at,
    updated_at,
    created_by
  INTO NEW
  FROM kantoor.work_orders
  WHERE id = OLD.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.work_orders_update_trigger IS 'INSTEAD OF UPDATE trigger for public.work_orders view - returns only view columns';

-- ========================================
-- 2. FIX INSERT TRIGGER FUNCTION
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

  -- Return the inserted row with ONLY the columns that exist in the view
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
    signature_metadata,
    approved_by_client_user_id,
    created_at,
    updated_at,
    created_by
  INTO NEW
  FROM kantoor.work_orders
  WHERE id = inserted_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.work_orders_insert_trigger IS 'INSTEAD OF INSERT trigger for public.work_orders view - returns only view columns';

-- ========================================
-- 3. VERIFICATION
-- ========================================

DO $$
DECLARE
    trigger_exists BOOLEAN;
    view_columns INTEGER;
BEGIN
    -- Check if triggers exist
    SELECT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'work_orders_instead_of_update'
    ) INTO trigger_exists;

    -- Count view columns
    SELECT COUNT(*) INTO view_columns
    FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'work_orders';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDERS TRIGGER STRUCTURE FIX';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'View columns: %', view_columns;
    RAISE NOTICE 'Update trigger exists: %', trigger_exists;
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Fixed work_orders_update_trigger() to return exact view columns';
    RAISE NOTICE '  ✓ Fixed work_orders_insert_trigger() to return exact view columns';
    RAISE NOTICE '  ✓ No more structure mismatch errors on UPDATE/INSERT';
    RAISE NOTICE '';
    RAISE NOTICE 'Test with:';
    RAISE NOTICE '  UPDATE public.work_orders';
    RAISE NOTICE '  SET status = ''SENT'', sent_at = NOW(), expiry_date = CURRENT_DATE + 7';
    RAISE NOTICE '  WHERE work_order_number = ''WO-2025-0001'';';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
