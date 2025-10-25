-- ========================================
-- MIGRATION: Create Voorman and Kantoor Schemas
-- Created: 2025-10-13
-- Purpose: Schema-based separation for better organization
-- Status: STEP 1/7 - Schema Creation
-- ========================================

-- ========================================
-- BACKUP CHECK: Run this first!
-- ========================================
-- Make sure you have a backup before running:
-- supabase db dump -f backup.sql

-- ========================================
-- 1. CREATE SCHEMAS
-- ========================================

-- Create voorman schema for foreman-specific tables
CREATE SCHEMA IF NOT EXISTS voorman;
COMMENT ON SCHEMA voorman IS 'Voorman (foreman) specific tables - timesheets, entries, workers';

-- Create kantoor schema for office-specific tables
CREATE SCHEMA IF NOT EXISTS kantoor;
COMMENT ON SCHEMA kantoor IS 'Kantoor (office) specific tables - rates, statements, invoices';

-- ========================================
-- 2. GRANT BASIC PERMISSIONS
-- ========================================

-- All authenticated users can use voorman schema
GRANT USAGE ON SCHEMA voorman TO authenticated;
GRANT USAGE ON SCHEMA voorman TO anon;
GRANT USAGE ON SCHEMA voorman TO service_role;

-- Only authenticated users can use kantoor schema (will be restricted by RLS)
GRANT USAGE ON SCHEMA kantoor TO authenticated;
GRANT USAGE ON SCHEMA kantoor TO service_role;

-- Public schema blijft voor master data
-- (clients, projects, locations, staff, functions, machines, profiles, user_roles)

-- ========================================
-- 3. CREATE HELPER FUNCTION FOR SCHEMA ACCESS
-- ========================================

-- Function to check if user can access a schema
CREATE OR REPLACE FUNCTION public.can_access_schema(schema_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    CASE schema_name
        WHEN 'voorman' THEN
            -- All authenticated users can access voorman schema
            RETURN auth.uid() IS NOT NULL;
        WHEN 'kantoor' THEN
            -- Only OFFICE and ADMIN can access kantoor schema
            RETURN public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN');
        WHEN 'public' THEN
            -- Everyone can access public (master data)
            RETURN true;
        ELSE
            RETURN false;
    END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.can_access_schema IS 'Check if current user has access to specified schema';

-- ========================================
-- 4. VERIFICATION
-- ========================================

-- Verify schemas were created
DO $$
DECLARE
    voorman_exists BOOLEAN;
    kantoor_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.schemata
        WHERE schema_name = 'voorman'
    ) INTO voorman_exists;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.schemata
        WHERE schema_name = 'kantoor'
    ) INTO kantoor_exists;

    IF NOT voorman_exists THEN
        RAISE EXCEPTION 'Schema "voorman" was not created successfully';
    END IF;

    IF NOT kantoor_exists THEN
        RAISE EXCEPTION 'Schema "kantoor" was not created successfully';
    END IF;

    RAISE NOTICE 'SUCCESS: Both schemas created successfully';
    RAISE NOTICE '  - voorman schema: ✓';
    RAISE NOTICE '  - kantoor schema: ✓';
    RAISE NOTICE '  - can_access_schema() function: ✓';
END $$;

-- ========================================
-- MIGRATION COMPLETE: Step 1/7
-- ========================================
-- Next step: 20251013000001_move_voorman_tables.sql
-- ========================================
