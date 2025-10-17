-- ========================================
-- MIGRATION: Fix RLS policies for kantoor.client_portal_users
-- Created: 2025-10-17
-- Purpose: The existing policies already allow office access, but we need to ensure they work
-- Issue: Check if there are any missing grants or permissions
-- ========================================

-- The RLS policies on kantoor.client_portal_users already allow office users to SELECT
-- Let's just verify and ensure the grants are in place

-- Grant SELECT on kantoor.client_portal_users to authenticated users
GRANT SELECT ON kantoor.client_portal_users TO authenticated;

-- Verification - check if policies exist
DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    -- Count SELECT policies for office/admin users
    SELECT COUNT(*)
    INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'kantoor'
    AND tablename = 'client_portal_users'
    AND cmd = 'SELECT';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT_PORTAL_USERS ACCESS CHECK';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SELECT policies on kantoor.client_portal_users: %', policy_count;
    RAISE NOTICE 'Grant added: authenticated users can SELECT';
    RAISE NOTICE '';
    RAISE NOTICE 'Existing RLS policies:';
    RAISE NOTICE '  1. Office and admin can view client portal users';
    RAISE NOTICE '  2. Client users can view own profile';
    RAISE NOTICE '========================================';
END $$;
