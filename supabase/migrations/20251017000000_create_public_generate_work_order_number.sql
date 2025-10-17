-- ========================================
-- MIGRATION: Create public wrapper for generate_work_order_number
-- Created: 2025-10-17
-- Purpose: Fix RPC call from frontend by creating public schema wrapper
-- Issue: Frontend calls public.generate_work_order_number but function exists in kantoor schema
-- ========================================

-- Create public wrapper function that calls the kantoor schema function
CREATE OR REPLACE FUNCTION public.generate_work_order_number()
RETURNS TEXT
SECURITY DEFINER
SET search_path = public, kantoor
LANGUAGE plpgsql
AS $$
BEGIN
    -- Call the actual function in kantoor schema
    RETURN kantoor.generate_work_order_number();
END;
$$;

-- Add comment
COMMENT ON FUNCTION public.generate_work_order_number IS
'Public wrapper for kantoor.generate_work_order_number() - allows RPC calls from frontend';

-- Grant execute permission to authenticated users (office staff)
GRANT EXECUTE ON FUNCTION public.generate_work_order_number() TO authenticated;

-- Verification
DO $$
DECLARE
    test_number TEXT;
BEGIN
    -- Test the function
    test_number := public.generate_work_order_number();

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC GENERATE_WORK_ORDER_NUMBER WRAPPER CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Test work order number: %', test_number;
    RAISE NOTICE 'Function is now accessible via Supabase RPC';
    RAISE NOTICE '========================================';
END $$;
