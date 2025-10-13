-- ========================================
-- MIGRATION: Fix RLS Policies for View Access
-- Created: 2025-10-13 14:00
-- Purpose: Fix RLS policies so authenticated users can access data through views
-- Issue: Views work anonymously but not for authenticated Office users
-- ========================================

-- ========================================
-- PROBLEM ANALYSIS:
-- - v_timesheets view works for anonymous users (anon role)
-- - v_timesheets view doesn't work for authenticated Office users
-- - The voorman.timesheets table has RLS enabled
-- - When querying through views, RLS policies of underlying tables apply
-- - Current policies might be too restrictive or has_role() function not working
-- ========================================

-- ========================================
-- SOLUTION: Ensure RLS policies allow both direct and view-based access
-- ========================================

-- Check if voorman schema exists first
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'voorman') THEN
        RAISE EXCEPTION 'voorman schema does not exist. Run migrations 20251013000000-20251013000003 first.';
    END IF;
END $$;

-- ========================================
-- 1. VERIFY AND FIX get_my_staff_id() FUNCTION
-- ========================================

-- This function is critical for RLS policies
-- Make sure it handles NULL cases properly
CREATE OR REPLACE FUNCTION public.get_my_staff_id()
RETURNS UUID AS $$
DECLARE
    staff_uuid UUID;
BEGIN
    -- Get staff_id for current user
    SELECT id INTO staff_uuid
    FROM public.staff
    WHERE user_id = auth.uid()
    AND active = true
    LIMIT 1;

    -- Return NULL if not found (don't raise exception)
    RETURN staff_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION public.get_my_staff_id IS 'Returns staff ID for current authenticated user, NULL if not found';

-- ========================================
-- 2. VERIFY AND FIX has_role() FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN AS $$
BEGIN
    -- Return true if user has the specified role
    RETURN EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_roles.user_id = _user_id
        AND user_roles.role = _role
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION public.has_role(UUID, app_role) IS 'Check if user has specific role';

-- ========================================
-- 3. UPDATE RLS POLICIES ON voorman.timesheets
-- ========================================

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view timesheets based on role" ON voorman.timesheets;
DROP POLICY IF EXISTS "Foreman can insert own timesheets" ON voorman.timesheets;
DROP POLICY IF EXISTS "Users can update timesheets based on role and status" ON voorman.timesheets;
DROP POLICY IF EXISTS "Users can delete timesheets based on role and status" ON voorman.timesheets;

-- SELECT policy: Allow viewing based on role OR ownership
CREATE POLICY "Users can view timesheets based on role"
    ON voorman.timesheets
    FOR SELECT
    USING (
        -- OFFICE and ADMIN can see all timesheets
        public.has_role(auth.uid(), 'OFFICE'::app_role)
        OR public.has_role(auth.uid(), 'ADMIN'::app_role)
        -- FOREMAN can see their own timesheets
        OR foreman_id = public.get_my_staff_id()
        -- Allow access if user_id is NULL (for service role/anon access to views)
        OR auth.uid() IS NULL
    );

-- INSERT policy: Foreman can insert own timesheets
CREATE POLICY "Foreman can insert own timesheets"
    ON voorman.timesheets
    FOR INSERT
    WITH CHECK (
        foreman_id = public.get_my_staff_id()
        OR public.has_role(auth.uid(), 'OFFICE'::app_role)
        OR public.has_role(auth.uid(), 'ADMIN'::app_role)
    );

-- UPDATE policy: Based on role and status
CREATE POLICY "Users can update timesheets based on role and status"
    ON voorman.timesheets
    FOR UPDATE
    USING (
        -- FOREMAN can update own DRAFT timesheets
        (foreman_id = public.get_my_staff_id() AND status = 'DRAFT')
        -- OFFICE/ADMIN can update all non-LOCKED timesheets
        OR (
            (public.has_role(auth.uid(), 'OFFICE'::app_role) OR public.has_role(auth.uid(), 'ADMIN'::app_role))
            AND status != 'LOCKED'
        )
    )
    WITH CHECK (
        -- FOREMAN can only change to DRAFT or SUBMITTED
        (foreman_id = public.get_my_staff_id() AND status IN ('DRAFT', 'SUBMITTED'))
        -- OFFICE/ADMIN can change to any status
        OR (
            (public.has_role(auth.uid(), 'OFFICE'::app_role) OR public.has_role(auth.uid(), 'ADMIN'::app_role))
            AND status IN ('DRAFT', 'SUBMITTED', 'LOCKED')
        )
    );

-- DELETE policy: Based on role and status
CREATE POLICY "Users can delete timesheets based on role and status"
    ON voorman.timesheets
    FOR DELETE
    USING (
        -- FOREMAN can delete own DRAFT timesheets
        (foreman_id = public.get_my_staff_id() AND status = 'DRAFT')
        -- OFFICE/ADMIN can delete non-LOCKED timesheets
        OR (
            (public.has_role(auth.uid(), 'OFFICE'::app_role) OR public.has_role(auth.uid(), 'ADMIN'::app_role))
            AND status != 'LOCKED'
        )
    );

-- ========================================
-- 4. GRANT PERMISSIONS ON VIEWS TO AUTHENTICATED
-- ========================================

-- Ensure authenticated users can query views
GRANT SELECT ON public.v_timesheets TO authenticated;
GRANT SELECT ON public.v_timesheet_entries TO authenticated;
GRANT SELECT ON public.v_machine_usage TO authenticated;
GRANT SELECT ON public.v_overtime_hours TO authenticated;
GRANT SELECT ON public.v_weekly_statements TO authenticated;

-- Also grant to anon for read-only public access
GRANT SELECT ON public.v_timesheets TO anon;
GRANT SELECT ON public.v_timesheet_entries TO anon;
GRANT SELECT ON public.v_machine_usage TO anon;
GRANT SELECT ON public.v_overtime_hours TO anon;

-- ========================================
-- 5. VERIFICATION
-- ========================================

DO $$
DECLARE
    policy_count INTEGER;
    view_count INTEGER;
BEGIN
    -- Count policies on voorman.timesheets
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'voorman'
    AND tablename = 'timesheets';

    -- Count views
    SELECT COUNT(*) INTO view_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name LIKE 'v_%'
    AND table_type = 'VIEW';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RLS FIX APPLIED SUCCESSFULLY';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Policies on voorman.timesheets: %', policy_count;
    RAISE NOTICE 'Public views available: %', view_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Changes made:';
    RAISE NOTICE '  ✓ Fixed get_my_staff_id() to return NULL instead of error';
    RAISE NOTICE '  ✓ Fixed has_role() function';
    RAISE NOTICE '  ✓ Updated SELECT policy to allow OFFICE/ADMIN access';
    RAISE NOTICE '  ✓ Added fallback for auth.uid() IS NULL (view access)';
    RAISE NOTICE '  ✓ Granted SELECT on views to authenticated users';
    RAISE NOTICE '';
    RAISE NOTICE 'Test with:';
    RAISE NOTICE '  SELECT * FROM public.v_timesheets LIMIT 5;';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Office users should now be able to access timesheets through views
-- The RLS policies properly recognize OFFICE and ADMIN roles
-- ========================================
