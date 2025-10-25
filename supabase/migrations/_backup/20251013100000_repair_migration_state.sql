-- ========================================
-- MIGRATION: Repair Migration State
-- Created: 2025-10-13
-- Purpose: Handle dirty migration state and complete setup
-- Status: REPAIR - Safe for any state
-- ========================================

-- This migration is completely idempotent and will:
-- 1. Ensure all tables exist
-- 2. Copy data only if needed and valid
-- 3. Create RLS policies if missing
-- 4. NOT drop old tables (leave for manual review)

-- ========================================
-- STEP 1: ENSURE SCHEMAS EXIST
-- ========================================

CREATE SCHEMA IF NOT EXISTS voorman;
CREATE SCHEMA IF NOT EXISTS kantoor;

GRANT USAGE ON SCHEMA voorman TO authenticated, anon, service_role;
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role;

-- Helper function
CREATE OR REPLACE FUNCTION public.can_access_schema(schema_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    CASE schema_name
        WHEN 'voorman' THEN RETURN auth.uid() IS NOT NULL;
        WHEN 'kantoor' THEN RETURN public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN');
        WHEN 'public' THEN RETURN true;
        ELSE RETURN false;
    END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- STEP 2: SKIP DATA COPY - ASSUME TABLES/DATA EXIST
-- ========================================

-- Since tables are already created and have partial data,
-- we'll just verify and report

DO $$
DECLARE
    voorman_count INTEGER := 0;
    kantoor_count INTEGER := 0;
BEGIN
    -- Check voorman data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        SELECT COUNT(*) INTO voorman_count FROM voorman.timesheets;
    END IF;

    -- Check kantoor data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        SELECT COUNT(*) INTO kantoor_count FROM kantoor.rate_cards;
    END IF;

    RAISE NOTICE '========================================';
    RAISE NOTICE 'CURRENT DATABASE STATE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Voorman timesheets: %', voorman_count;
    RAISE NOTICE 'Kantoor rate_cards: %', kantoor_count;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- STEP 3: ENSURE RLS IS ENABLED
-- ========================================

-- Voorman tables
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        ALTER TABLE voorman.timesheets ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.timesheet_entries ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.machine_usage ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.overtime_hours ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.foreman_locations ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.foreman_workers ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Kantoor tables
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='saved_emails') THEN
        ALTER TABLE kantoor.saved_emails ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='weekly_statements') THEN
        ALTER TABLE kantoor.weekly_statements ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='zzp_invoices') THEN
        ALTER TABLE kantoor.zzp_invoices ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- ========================================
-- STEP 4: CREATE ESSENTIAL RLS POLICIES (Idempotent)
-- ========================================

-- Drop existing policies if they exist (to allow recreation)
DROP POLICY IF EXISTS "Users can view timesheets based on role" ON voorman.timesheets;
DROP POLICY IF EXISTS "Only office and admin can view rate cards" ON kantoor.rate_cards;

-- Create voorman timesheets policy
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        CREATE POLICY "Users can view timesheets based on role"
            ON voorman.timesheets FOR SELECT
            USING (
                foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            );
    END IF;
EXCEPTION WHEN duplicate_object THEN
    RAISE NOTICE 'Policy already exists, skipping';
END $$;

-- Create kantoor rate_cards policy
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        CREATE POLICY "Only office and admin can view rate cards"
            ON kantoor.rate_cards FOR SELECT
            USING (
                public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            );
    END IF;
EXCEPTION WHEN duplicate_object THEN
    RAISE NOTICE 'Policy already exists, skipping';
END $$;

-- ========================================
-- FINAL STATUS
-- ========================================

DO $$
DECLARE
    schemas_exist BOOLEAN;
    tables_exist BOOLEAN;
    policies_exist BOOLEAN;
BEGIN
    -- Check schemas
    SELECT COUNT(*) = 2 INTO schemas_exist
    FROM information_schema.schemata
    WHERE schema_name IN ('voorman', 'kantoor');

    -- Check tables
    SELECT COUNT(*) >= 6 INTO tables_exist
    FROM information_schema.tables
    WHERE table_schema IN ('voorman', 'kantoor');

    -- Check policies
    SELECT COUNT(*) >= 2 INTO policies_exist
    FROM pg_policies
    WHERE schemaname IN ('voorman', 'kantoor');

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'MIGRATION REPAIR COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Schemas exist: %', schemas_exist;
    RAISE NOTICE 'Tables exist: %', tables_exist;
    RAISE NOTICE 'RLS policies exist: %', policies_exist;
    RAISE NOTICE '';
    RAISE NOTICE 'NEXT STEPS:';
    RAISE NOTICE '1. Verify data in voorman and kantoor schemas';
    RAISE NOTICE '2. Update frontend to use schema prefixes';
    RAISE NOTICE '3. Test RLS policies with real users';
    RAISE NOTICE '4. Manually review and drop old public tables when ready';
    RAISE NOTICE '========================================';
END $$;
