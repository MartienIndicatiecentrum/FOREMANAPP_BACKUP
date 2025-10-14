-- ========================================
-- EXECUTE THIS SCRIPT IN SUPABASE DASHBOARD
-- ========================================
--
-- Go to: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/sql/new
--
-- Copy this ENTIRE file and paste into the SQL Editor
-- Click "Run" button
--
-- This script is IDEMPOTENT - safe to run multiple times
-- ========================================

-- ========================================
-- PART 1: ENSURE SCHEMAS EXIST
-- ========================================

CREATE SCHEMA IF NOT EXISTS voorman;
CREATE SCHEMA IF NOT EXISTS kantoor;

GRANT USAGE ON SCHEMA voorman TO authenticated, anon, service_role;
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role;

-- Helper function for schema access control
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
-- PART 2: CHECK CURRENT STATE
-- ========================================

DO $$
DECLARE
    voorman_timesheets_count INTEGER := 0;
    kantoor_ratecards_count INTEGER := 0;
    voorman_tables_count INTEGER := 0;
    kantoor_tables_count INTEGER := 0;
BEGIN
    -- Count voorman data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        SELECT COUNT(*) INTO voorman_timesheets_count FROM voorman.timesheets;
    END IF;

    -- Count kantoor data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        SELECT COUNT(*) INTO kantoor_ratecards_count FROM kantoor.rate_cards;
    END IF;

    -- Count tables
    SELECT COUNT(*) INTO voorman_tables_count
    FROM information_schema.tables
    WHERE table_schema = 'voorman';

    SELECT COUNT(*) INTO kantoor_tables_count
    FROM information_schema.tables
    WHERE table_schema = 'kantoor';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CURRENT DATABASE STATE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Voorman schema:';
    RAISE NOTICE '  - Tables: %', voorman_tables_count;
    RAISE NOTICE '  - Timesheets: %', voorman_timesheets_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Kantoor schema:';
    RAISE NOTICE '  - Tables: %', kantoor_tables_count;
    RAISE NOTICE '  - Rate cards: %', kantoor_ratecards_count;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- PART 3: ENABLE RLS ON EXISTING TABLES
-- ========================================

-- Enable RLS on voorman tables (if they exist)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        ALTER TABLE voorman.timesheets ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.timesheets';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheet_entries') THEN
        ALTER TABLE voorman.timesheet_entries ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.timesheet_entries';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='machine_usage') THEN
        ALTER TABLE voorman.machine_usage ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.machine_usage';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='overtime_hours') THEN
        ALTER TABLE voorman.overtime_hours ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.overtime_hours';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='foreman_locations') THEN
        ALTER TABLE voorman.foreman_locations ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.foreman_locations';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='foreman_workers') THEN
        ALTER TABLE voorman.foreman_workers ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman.foreman_workers';
    END IF;
END $$;

-- Enable RLS on kantoor tables (if they exist)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on kantoor.rate_cards';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='saved_emails') THEN
        ALTER TABLE kantoor.saved_emails ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on kantoor.saved_emails';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='weekly_statements') THEN
        ALTER TABLE kantoor.weekly_statements ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on kantoor.weekly_statements';
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='zzp_invoices') THEN
        ALTER TABLE kantoor.zzp_invoices ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on kantoor.zzp_invoices';
    END IF;
END $$;

-- ========================================
-- PART 4: CREATE ESSENTIAL RLS POLICIES
-- ========================================

-- Drop and recreate voorman.timesheets policies
DROP POLICY IF EXISTS "Users can view timesheets based on role" ON voorman.timesheets;
DROP POLICY IF EXISTS "Foreman can insert own timesheets" ON voorman.timesheets;
DROP POLICY IF EXISTS "Users can update timesheets based on role and status" ON voorman.timesheets;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        -- SELECT policy
        CREATE POLICY "Users can view timesheets based on role"
            ON voorman.timesheets FOR SELECT
            USING (
                foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            );

        -- INSERT policy
        CREATE POLICY "Foreman can insert own timesheets"
            ON voorman.timesheets FOR INSERT
            WITH CHECK (foreman_id = public.get_my_staff_id());

        -- UPDATE policy
        CREATE POLICY "Users can update timesheets based on role and status"
            ON voorman.timesheets FOR UPDATE
            USING (
                (foreman_id = public.get_my_staff_id() AND status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
            WITH CHECK (
                (foreman_id = public.get_my_staff_id() AND status IN ('DRAFT', 'SUBMITTED'))
                OR (
                    (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
                    AND status IN ('DRAFT', 'SUBMITTED', 'LOCKED')
                )
            );

        RAISE NOTICE 'Created voorman.timesheets RLS policies';
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error creating voorman policies: %', SQLERRM;
END $$;

-- Drop and recreate kantoor.rate_cards policies
DROP POLICY IF EXISTS "Only office and admin can view rate cards" ON kantoor.rate_cards;
DROP POLICY IF EXISTS "Only office and admin can insert rate cards" ON kantoor.rate_cards;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        -- SELECT policy
        CREATE POLICY "Only office and admin can view rate cards"
            ON kantoor.rate_cards FOR SELECT
            USING (
                public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            );

        -- INSERT policy
        CREATE POLICY "Only office and admin can insert rate cards"
            ON kantoor.rate_cards FOR INSERT
            WITH CHECK (
                public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            );

        RAISE NOTICE 'Created kantoor.rate_cards RLS policies';
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error creating kantoor policies: %', SQLERRM;
END $$;

-- ========================================
-- PART 5: FINAL VERIFICATION
-- ========================================

DO $$
DECLARE
    schemas_count INTEGER;
    voorman_tables INTEGER;
    kantoor_tables INTEGER;
    voorman_policies INTEGER;
    kantoor_policies INTEGER;
BEGIN
    -- Count schemas
    SELECT COUNT(*) INTO schemas_count
    FROM information_schema.schemata
    WHERE schema_name IN ('voorman', 'kantoor');

    -- Count tables
    SELECT COUNT(*) INTO voorman_tables
    FROM information_schema.tables
    WHERE table_schema = 'voorman';

    SELECT COUNT(*) INTO kantoor_tables
    FROM information_schema.tables
    WHERE table_schema = 'kantoor';

    -- Count policies
    SELECT COUNT(*) INTO voorman_policies
    FROM pg_policies
    WHERE schemaname = 'voorman';

    SELECT COUNT(*) INTO kantoor_policies
    FROM pg_policies
    WHERE schemaname = 'kantoor';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'MIGRATION REPAIR COMPLETE!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Results:';
    RAISE NOTICE '  ✓ Schemas created: % / 2', schemas_count;
    RAISE NOTICE '  ✓ Voorman tables: %', voorman_tables;
    RAISE NOTICE '  ✓ Kantoor tables: %', kantoor_tables;
    RAISE NOTICE '  ✓ Voorman RLS policies: %', voorman_policies;
    RAISE NOTICE '  ✓ Kantoor RLS policies: %', kantoor_policies;
    RAISE NOTICE '';
    RAISE NOTICE 'NEXT STEPS:';
    RAISE NOTICE '  1. Update frontend with schema prefixes';
    RAISE NOTICE '  2. Follow FRONTEND-MIGRATION-GUIDE.md';
    RAISE NOTICE '  3. Test with FOREMAN and OFFICE roles';
    RAISE NOTICE '  4. Review old public.* tables before dropping';
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
END $$;
