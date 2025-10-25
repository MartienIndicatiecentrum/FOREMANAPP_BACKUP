-- ========================================
-- MIGRATION: Temporary Development-Friendly RLS for Projects
-- Created: 2025-10-17 12:00:00
-- Purpose: Allow test workflow to create projects in development
-- Status: ⚠️ TEMPORARY - MUST BE REMOVED BEFORE PRODUCTION
-- ========================================

-- ⚠️⚠️⚠️ WARNING ⚠️⚠️⚠️
-- This migration temporarily loosens RLS policies for development/testing.
-- BEFORE GOING TO PRODUCTION, run the companion migration:
--   20251017120001_production_rls_projects.sql
-- ⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️⚠️

-- ========================================
-- DEVELOPMENT-ONLY: Loosen Projects RLS
-- ========================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Users can modify projects" ON public.projects;

-- Create development-friendly policies (split ALL into separate operations)
CREATE POLICY "Users can insert projects (DEV)" ON public.projects
FOR INSERT
WITH CHECK (
    -- ⚠️ DEV ONLY: Allow all authenticated users to create projects
    -- PRODUCTION: Should be OFFICE/ADMIN only
    auth.uid() IS NOT NULL
);

CREATE POLICY "Users can update projects (DEV)" ON public.projects
FOR UPDATE
USING (
    -- ⚠️ DEV ONLY: Allow all authenticated users
    -- PRODUCTION: Should be OFFICE/ADMIN only
    auth.uid() IS NOT NULL
);

CREATE POLICY "Users can delete projects (DEV)" ON public.projects
FOR DELETE
USING (
    -- ⚠️ DEV ONLY: Allow all authenticated users
    -- PRODUCTION: Should be OFFICE/ADMIN only
    auth.uid() IS NOT NULL
);

-- ========================================
-- VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '⚠️  DEVELOPMENT RLS POLICIES ACTIVE ⚠️';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Projects table: ALL authenticated users can INSERT/UPDATE/DELETE';
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  BEFORE PRODUCTION DEPLOYMENT:';
    RAISE NOTICE '   Run: 20251017120001_production_rls_projects.sql';
    RAISE NOTICE '   This will restore secure OFFICE/ADMIN-only policies';
    RAISE NOTICE '========================================';
END $$;

-- Add warning comment
COMMENT ON TABLE public.projects IS '⚠️ DEV MODE: Temporarily allows all users to modify. Restore production policies before deployment!';
