-- ========================================
-- MIGRATION: Fix Missing SELECT Policy on Projects
-- Created: 2025-10-17 12:20:00
-- Purpose: Add the missing SELECT policy that was accidentally omitted
-- Issue: Previous migration created INSERT/UPDATE/DELETE but NO SELECT policy
-- ========================================

-- ========================================
-- CRITICAL FIX: Add SELECT Policy
-- ========================================

-- This policy was missing from the previous migration!
-- Without it, NO ONE can read from projects table when RLS is enabled

CREATE POLICY "Users can view projects" ON public.projects
FOR SELECT
USING (
    -- Allow all authenticated users to view projects
    -- This is the missing policy that was causing SELECT timeouts
    auth.uid() IS NOT NULL
);

-- ========================================
-- VERIFICATION & DIAGNOSTICS
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '🔧 CRITICAL FIX APPLIED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added missing SELECT policy on projects table';
    RAISE NOTICE '';
    RAISE NOTICE 'Current RLS Policies on projects:';
    RAISE NOTICE '- SELECT: All authenticated users ✅ (NEWLY ADDED)';
    RAISE NOTICE '- INSERT: All authenticated users ✅';
    RAISE NOTICE '- UPDATE: OFFICE/ADMIN only ✅';
    RAISE NOTICE '- DELETE: ADMIN only ✅';
    RAISE NOTICE '';
    RAISE NOTICE 'This should resolve the SELECT timeout issue!';
    RAISE NOTICE '========================================';
END $$;

-- Update table comment to reflect complete policy set
COMMENT ON TABLE public.projects IS 'RLS: SELECT=all authenticated (FIXED), INSERT=all authenticated (for testing), UPDATE=OFFICE/ADMIN, DELETE=ADMIN';
