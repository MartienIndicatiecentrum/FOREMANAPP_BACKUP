-- Fix RLS on public.client_portal_users to allow view queries
-- The work_orders view needs to query this table in its WHERE clause
-- Without this policy, office users get "permission denied" when accessing the view

-- ========================================
-- Add RLS policy to allow authenticated users to query client_portal_users
-- This is needed for the work_orders view WHERE clause to execute
-- ========================================

-- Check if the policy already exists, if not create it
DO $$
BEGIN
    -- Drop existing policy if it exists
    DROP POLICY IF EXISTS "Allow authenticated to query for access checks" ON public.client_portal_users;

    -- Create new policy
    CREATE POLICY "Allow authenticated to query for access checks"
        ON public.client_portal_users FOR SELECT
        TO authenticated
        USING (true);

    RAISE NOTICE 'Policy created: authenticated users can query client_portal_users for access checks';
END $$;

-- ========================================
-- Do the same for public.client_access table
-- ========================================

DO $$
BEGIN
    -- Drop existing policy if it exists
    DROP POLICY IF EXISTS "Allow authenticated to query client access" ON public.client_access;

    -- Create new policy
    CREATE POLICY "Allow authenticated to query client access"
        ON public.client_access FOR SELECT
        TO authenticated
        USING (true);

    RAISE NOTICE 'Policy created: authenticated users can query client_access for access checks';
END $$;

-- ========================================
-- Verification
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC CLIENT PORTAL TABLES RLS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Changes applied:';
    RAISE NOTICE '  - Added RLS policy to allow authenticated users to query public.client_portal_users';
    RAISE NOTICE '  - Added RLS policy to allow authenticated users to query public.client_access';
    RAISE NOTICE '  - This allows work_orders view WHERE clause to execute properly';
    RAISE NOTICE '';
    RAISE NOTICE 'Office users can now access work_orders view without permission errors';
    RAISE NOTICE '========================================';
END $$;
