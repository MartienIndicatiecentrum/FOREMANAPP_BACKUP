-- ========================================
-- DIAGNOSTIC: Check Current RLS Policies (Fixed)
-- Created: 2025-10-17 12:22:00
-- Purpose: Diagnose the actual RLS policies and configuration
-- ========================================

-- Show all policies on projects table
DO $$
DECLARE
    policy_record RECORD;
    is_rls_enabled BOOLEAN;
BEGIN
    -- Check if RLS is enabled
    SELECT relrowsecurity INTO is_rls_enabled
    FROM pg_class
    WHERE relname = 'projects'
    AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '🔍 RLS DIAGNOSTIC FOR PROJECTS TABLE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RLS Enabled: %', is_rls_enabled;
    RAISE NOTICE '';
    RAISE NOTICE 'Current Policies:';
    RAISE NOTICE '----------------------------------------';

    FOR policy_record IN
        SELECT
            policyname,
            cmd,
            permissive,
            qual,
            with_check
        FROM pg_policies
        WHERE tablename = 'projects'
        AND schemaname = 'public'
        ORDER BY cmd, policyname
    LOOP
        RAISE NOTICE '';
        RAISE NOTICE 'Policy: % (% - %)',
            policy_record.policyname,
            policy_record.cmd,
            policy_record.permissive;
        RAISE NOTICE '  USING: %', policy_record.qual;
        IF policy_record.with_check IS NOT NULL THEN
            RAISE NOTICE '  WITH CHECK: %', policy_record.with_check;
        END IF;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ℹ️  If you see NO policies listed above but RLS is enabled,';
    RAISE NOTICE '   that means NOBODY can access the table!';
    RAISE NOTICE '========================================';
END $$;
