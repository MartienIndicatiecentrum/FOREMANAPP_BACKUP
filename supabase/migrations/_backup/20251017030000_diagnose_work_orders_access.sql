-- ========================================
-- MIGRATION: Diagnose Work Orders View Access
-- Created: 2025-10-17
-- Purpose: Add diagnostic logging and check view accessibility
-- ========================================

-- ========================================
-- 1. CHECK VIEW STRUCTURE AND PERMISSIONS
-- ========================================

DO $$
DECLARE
    view_exists BOOLEAN;
    view_count INTEGER;
    kantoor_count INTEGER;
    has_office_role BOOLEAN;
BEGIN
    -- Check if view exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public' AND table_name = 'work_orders'
    ) INTO view_exists;

    -- Count records in public view
    SELECT COUNT(*) INTO view_count FROM public.work_orders;

    -- Count records in kantoor schema
    SELECT COUNT(*) INTO kantoor_count FROM kantoor.work_orders;

    -- Check if current user has OFFICE role (will be FALSE for migrations)
    SELECT COALESCE(public.has_role(auth.uid(), 'OFFICE'), FALSE) INTO has_office_role;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDERS VIEW DIAGNOSTICS';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'View exists in public schema: %', view_exists;
    RAISE NOTICE 'Records in public.work_orders view: %', view_count;
    RAISE NOTICE 'Records in kantoor.work_orders table: %', kantoor_count;
    RAISE NOTICE 'Current user has OFFICE role: %', has_office_role;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- 2. VERIFY VIEW DEFINITION
-- ========================================

-- Show view definition
SELECT
    table_schema,
    table_name,
    view_definition
FROM information_schema.views
WHERE table_schema = 'public' AND table_name = 'work_orders';

-- ========================================
-- 3. CHECK FOR ANY PERMISSION ISSUES
-- ========================================

-- Verify grants on public.work_orders view
SELECT
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name = 'work_orders';

-- ========================================
-- 4. TEST SIMPLE QUERY
-- ========================================

-- Try simple select to see if basic access works
DO $$
DECLARE
    test_count INTEGER;
    error_message TEXT;
BEGIN
    BEGIN
        SELECT COUNT(*) INTO test_count
        FROM public.work_orders
        LIMIT 1;

        RAISE NOTICE 'Simple SELECT test successful: % records', test_count;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_message = MESSAGE_TEXT;
        RAISE WARNING 'Simple SELECT test failed: %', error_message;
    END;
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
