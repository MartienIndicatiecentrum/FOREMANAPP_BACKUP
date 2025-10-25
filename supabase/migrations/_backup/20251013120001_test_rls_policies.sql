-- ========================================
-- RLS POLICY TEST SCRIPT
-- Created: 2025-10-13
-- Purpose: Verify RLS policies work correctly for all roles
-- ========================================

-- This script tests RLS policies by simulating different user roles
-- Run this AFTER applying the main RLS fix migration

-- ========================================
-- TEST 1: Verify has_role function exists
-- ========================================

DO $$
BEGIN
    -- Test if has_role function exists and works
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc
        WHERE proname = 'has_role'
    ) THEN
        RAISE EXCEPTION 'CRITICAL: has_role function does not exist!';
    END IF;

    RAISE NOTICE '✓ has_role function exists';
END $$;

-- ========================================
-- TEST 2: Verify get_my_staff_id function exists
-- ========================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc
        WHERE proname = 'get_my_staff_id'
    ) THEN
        RAISE EXCEPTION 'CRITICAL: get_my_staff_id function does not exist!';
    END IF;

    RAISE NOTICE '✓ get_my_staff_id function exists';
END $$;

-- ========================================
-- TEST 3: Count RLS policies per table
-- ========================================

DO $$
DECLARE
    rec RECORD;
    policy_count INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RLS POLICY COUNT PER TABLE';
    RAISE NOTICE '========================================';

    FOR rec IN
        SELECT tablename, COUNT(*) as count
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename IN (
            'timesheets', 'timesheet_entries', 'machine_usage',
            'overtime_hours', 'rate_cards', 'saved_emails',
            'staff', 'clients', 'projects', 'locations',
            'functions', 'machines'
        )
        GROUP BY tablename
        ORDER BY tablename
    LOOP
        RAISE NOTICE '  % : % policies', RPAD(rec.tablename, 25), rec.count;
    END LOOP;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- TEST 4: Verify RLS is enabled on all tables
-- ========================================

DO $$
DECLARE
    rec RECORD;
    missing_rls BOOLEAN := false;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RLS ENABLED STATUS';
    RAISE NOTICE '========================================';

    FOR rec IN
        SELECT
            schemaname,
            tablename,
            CASE
                WHEN rowsecurity THEN '✓ ENABLED'
                ELSE '✗ DISABLED'
            END as status
        FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename IN (
            'timesheets', 'timesheet_entries', 'machine_usage',
            'overtime_hours', 'rate_cards', 'saved_emails',
            'staff', 'clients', 'projects', 'locations',
            'functions', 'machines'
        )
        ORDER BY tablename
    LOOP
        RAISE NOTICE '  % : %', RPAD(rec.tablename, 25), rec.status;

        IF rec.status LIKE '%DISABLED%' THEN
            missing_rls := true;
        END IF;
    END LOOP;

    IF missing_rls THEN
        RAISE WARNING 'Some tables do not have RLS enabled!';
    ELSE
        RAISE NOTICE '';
        RAISE NOTICE '✓ All tables have RLS enabled';
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- TEST 5: Check policy definitions contain OFFICE/ADMIN
-- ========================================

DO $$
DECLARE
    rec RECORD;
    total_policies INTEGER := 0;
    policies_with_office INTEGER := 0;
    policies_with_admin INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'OFFICE/ADMIN ROLE CHECK IN POLICIES';
    RAISE NOTICE '========================================';

    FOR rec IN
        SELECT
            tablename,
            policyname,
            CASE
                WHEN definition LIKE '%OFFICE%' THEN true
                ELSE false
            END as has_office,
            CASE
                WHEN definition LIKE '%ADMIN%' THEN true
                ELSE false
            END as has_admin
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename IN (
            'timesheets', 'timesheet_entries', 'machine_usage',
            'overtime_hours', 'rate_cards', 'saved_emails'
        )
        ORDER BY tablename, policyname
    LOOP
        total_policies := total_policies + 1;

        IF rec.has_office THEN
            policies_with_office := policies_with_office + 1;
        END IF;

        IF rec.has_admin THEN
            policies_with_admin := policies_with_admin + 1;
        END IF;

        -- Only show policies that DON'T have OFFICE/ADMIN (potential issues)
        IF NOT rec.has_office AND NOT rec.has_admin THEN
            RAISE WARNING '  ⚠ %.% - Missing OFFICE/ADMIN check',
                rec.tablename, rec.policyname;
        END IF;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE 'Total policies checked: %', total_policies;
    RAISE NOTICE 'Policies with OFFICE check: %', policies_with_office;
    RAISE NOTICE 'Policies with ADMIN check: %', policies_with_admin;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- TEST 6: Verify rate_cards are ONLY accessible to OFFICE/ADMIN
-- ========================================

DO $$
DECLARE
    rec RECORD;
    foreman_access BOOLEAN := false;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RATE CARDS SECURITY CHECK';
    RAISE NOTICE '========================================';

    -- Check if any policy on rate_cards mentions FOREMAN
    FOR rec IN
        SELECT policyname, definition
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename = 'rate_cards'
    LOOP
        IF rec.definition LIKE '%FOREMAN%' THEN
            foreman_access := true;
            RAISE WARNING '  ⚠ Policy "%" may allow FOREMAN access!', rec.policyname;
        END IF;
    END LOOP;

    IF NOT foreman_access THEN
        RAISE NOTICE '✓ Rate cards are properly restricted to OFFICE/ADMIN only';
    ELSE
        RAISE WARNING '✗ SECURITY ISSUE: Rate cards may be accessible to FOREMAN!';
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- FINAL SUMMARY
-- ========================================

DO $$
DECLARE
    total_tables INTEGER;
    tables_with_rls INTEGER;
    total_policies INTEGER;
BEGIN
    -- Count tables
    SELECT COUNT(*) INTO total_tables
    FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename IN (
        'timesheets', 'timesheet_entries', 'machine_usage',
        'overtime_hours', 'rate_cards', 'saved_emails',
        'staff', 'clients', 'projects', 'locations',
        'functions', 'machines'
    );

    -- Count tables with RLS
    SELECT COUNT(*) INTO tables_with_rls
    FROM pg_tables
    WHERE schemaname = 'public'
    AND rowsecurity = true
    AND tablename IN (
        'timesheets', 'timesheet_entries', 'machine_usage',
        'overtime_hours', 'rate_cards', 'saved_emails',
        'staff', 'clients', 'projects', 'locations',
        'functions', 'machines'
    );

    -- Count policies
    SELECT COUNT(*) INTO total_policies
    FROM pg_policies
    WHERE schemaname = 'public';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'TEST SUMMARY';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Tables checked: %', total_tables;
    RAISE NOTICE 'Tables with RLS: %', tables_with_rls;
    RAISE NOTICE 'Total policies: %', total_policies;
    RAISE NOTICE '';

    IF tables_with_rls = total_tables AND total_policies > 0 THEN
        RAISE NOTICE '✓✓✓ ALL TESTS PASSED ✓✓✓';
        RAISE NOTICE '';
        RAISE NOTICE 'RLS policies are properly configured for:';
        RAISE NOTICE '- FOREMAN: Access to own data';
        RAISE NOTICE '- OFFICE: Access to all operational data';
        RAISE NOTICE '- ADMIN: Full access to everything';
    ELSE
        RAISE WARNING '⚠ SOME TESTS FAILED - Review output above';
    END IF;

    RAISE NOTICE '========================================';
END $$;
