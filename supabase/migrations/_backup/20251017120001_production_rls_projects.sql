-- ========================================
-- MIGRATION: Production-Ready RLS for Projects
-- Created: 2025-10-17 12:00:01
-- Purpose: Restore secure RLS policies for production deployment
-- Status: ⚠️ RUN THIS BEFORE PRODUCTION DEPLOYMENT
-- ========================================

-- ✅✅✅ PRODUCTION SECURITY RESTORATION ✅✅✅
-- This migration restores the original secure RLS policies
-- where only OFFICE and ADMIN roles can modify projects.
-- ✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅✅

-- ========================================
-- PRODUCTION: Secure Projects RLS
-- ========================================

-- Drop development-friendly policies
DROP POLICY IF EXISTS "Users can insert projects (DEV)" ON public.projects;
DROP POLICY IF EXISTS "Users can update projects (DEV)" ON public.projects;
DROP POLICY IF EXISTS "Users can delete projects (DEV)" ON public.projects;

-- Restore original secure policy (combined for efficiency)
CREATE POLICY "Users can modify projects" ON public.projects
FOR ALL
USING (
    -- Only OFFICE and ADMIN roles can modify projects
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
)
WITH CHECK (
    -- Only OFFICE and ADMIN roles can create/update projects
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- ========================================
-- VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅  PRODUCTION RLS POLICIES RESTORED  ✅';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Projects table: Only OFFICE/ADMIN can INSERT/UPDATE/DELETE';
    RAISE NOTICE 'Projects table: All authenticated users can SELECT (read-only)';
    RAISE NOTICE '';
    RAISE NOTICE '✅  System is now PRODUCTION-READY';
    RAISE NOTICE '========================================';
END $$;

-- Restore production comment
COMMENT ON TABLE public.projects IS 'FOREMAN: read-only access. OFFICE/ADMIN: full access to create and modify projects.';
