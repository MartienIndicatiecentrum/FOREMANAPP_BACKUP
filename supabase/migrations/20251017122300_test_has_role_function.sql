-- ========================================
-- DIAGNOSTIC: Test has_role Function
-- Created: 2025-10-17 12:23:00
-- Purpose: Check if has_role() function exists and works
-- ========================================

DO $$
DECLARE
    func_exists BOOLEAN;
    test_result BOOLEAN;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '🔍 TESTING has_role() FUNCTION';
    RAISE NOTICE '========================================';

    -- Check if function exists
    SELECT EXISTS (
        SELECT 1 FROM pg_proc
        WHERE proname = 'has_role'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) INTO func_exists;

    RAISE NOTICE 'has_role() function exists: %', func_exists;

    IF NOT func_exists THEN
        RAISE NOTICE '❌ CRITICAL: has_role() function is MISSING!';
        RAISE NOTICE '   This would cause ALL queries using it to FAIL or HANG!';
        RAISE NOTICE '   Policies using has_role():';
        RAISE NOTICE '   - projects_admin_office_manage';
        RAISE NOTICE '   - projects_foreman_read';
        RAISE NOTICE '   - projects_office_read';
        RAISE NOTICE '   - Users can update projects';
        RAISE NOTICE '   - Users can delete projects';
    ELSE
        RAISE NOTICE '✅ has_role() function exists';

        -- Try to call it (this might fail if it's broken)
        BEGIN
            SELECT public.has_role(auth.uid(), 'ADMIN'::app_role) INTO test_result;
            RAISE NOTICE '✅ has_role() function call succeeded (returned: %)', test_result;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '❌ has_role() function call FAILED: %', SQLERRM;
            RAISE NOTICE '   This would cause queries to hang or fail!';
        END;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
END $$;
