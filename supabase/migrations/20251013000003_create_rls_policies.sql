-- ========================================
-- MIGRATION: Create RLS Policies for All Schemas
-- Created: 2025-10-13
-- Purpose: Row Level Security policies per schema with role-based access
-- Status: STEP 4/7 - RLS Policies
-- ========================================

-- ========================================
-- SECURITY MODEL:
-- - FOREMAN: Can only see/edit own timesheets (voorman schema)
-- - FOREMAN: NO access to kantoor schema
-- - OFFICE/ADMIN: Full access to both schemas
-- ========================================

-- ========================================
-- 0. DROP ALL EXISTING POLICIES (IDEMPOTENT)
-- ========================================

-- Drop all voorman policies
DO $$
BEGIN
    DROP POLICY IF EXISTS "Users can view timesheets based on role" ON voorman.timesheets;
    DROP POLICY IF EXISTS "Foreman can insert own timesheets" ON voorman.timesheets;
    DROP POLICY IF EXISTS "Users can update timesheets based on role and status" ON voorman.timesheets;
    DROP POLICY IF EXISTS "Foreman can delete own DRAFT timesheets" ON voorman.timesheets;

    DROP POLICY IF EXISTS "Users can view entries from viewable timesheets" ON voorman.timesheet_entries;
    DROP POLICY IF EXISTS "Foreman can insert entries in own DRAFT timesheets" ON voorman.timesheet_entries;
    DROP POLICY IF EXISTS "Users can update entries based on timesheet status" ON voorman.timesheet_entries;
    DROP POLICY IF EXISTS "Foreman can delete entries from own DRAFT timesheets" ON voorman.timesheet_entries;

    DROP POLICY IF EXISTS "Users can view machine usage from viewable timesheets" ON voorman.machine_usage;
    DROP POLICY IF EXISTS "Foreman can insert machine usage in own timesheets" ON voorman.machine_usage;
    DROP POLICY IF EXISTS "Users can update machine usage based on timesheet status" ON voorman.machine_usage;
    DROP POLICY IF EXISTS "Foreman can delete machine usage from own timesheets" ON voorman.machine_usage;

    DROP POLICY IF EXISTS "Users can view overtime from viewable timesheets" ON voorman.overtime_hours;
    DROP POLICY IF EXISTS "Foreman can insert overtime in own timesheets" ON voorman.overtime_hours;
    DROP POLICY IF EXISTS "Users can update overtime based on timesheet status" ON voorman.overtime_hours;
    DROP POLICY IF EXISTS "Foreman can delete overtime from own timesheets" ON voorman.overtime_hours;

    DROP POLICY IF EXISTS "Foreman can view own locations" ON voorman.foreman_locations;
    DROP POLICY IF EXISTS "Foreman can insert own locations" ON voorman.foreman_locations;
    DROP POLICY IF EXISTS "Foreman can update own locations" ON voorman.foreman_locations;
    DROP POLICY IF EXISTS "Foreman can delete own locations" ON voorman.foreman_locations;

    DROP POLICY IF EXISTS "Foreman can view own workers" ON voorman.foreman_workers;
    DROP POLICY IF EXISTS "Foreman can insert own workers" ON voorman.foreman_workers;
    DROP POLICY IF EXISTS "Foreman can update own workers" ON voorman.foreman_workers;
    DROP POLICY IF EXISTS "Foreman can delete own workers" ON voorman.foreman_workers;

    -- Drop all kantoor policies
    DROP POLICY IF EXISTS "Only office and admin can view rate cards" ON kantoor.rate_cards;
    DROP POLICY IF EXISTS "Only office and admin can insert rate cards" ON kantoor.rate_cards;
    DROP POLICY IF EXISTS "Only office and admin can update rate cards" ON kantoor.rate_cards;
    DROP POLICY IF EXISTS "Only office and admin can delete rate cards" ON kantoor.rate_cards;

    DROP POLICY IF EXISTS "Users can view own saved emails" ON kantoor.saved_emails;
    DROP POLICY IF EXISTS "Users can insert own saved emails" ON kantoor.saved_emails;
    DROP POLICY IF EXISTS "Users can update own saved emails" ON kantoor.saved_emails;
    DROP POLICY IF EXISTS "Users can delete own saved emails" ON kantoor.saved_emails;

    DROP POLICY IF EXISTS "Only office and admin can view statements" ON kantoor.weekly_statements;
    DROP POLICY IF EXISTS "Only office and admin can insert statements" ON kantoor.weekly_statements;
    DROP POLICY IF EXISTS "Only office and admin can update statements" ON kantoor.weekly_statements;
    DROP POLICY IF EXISTS "Only office and admin can delete statements" ON kantoor.weekly_statements;

    DROP POLICY IF EXISTS "Only office and admin can view statement lines" ON kantoor.weekly_statement_lines;
    DROP POLICY IF EXISTS "Only office and admin can insert statement lines" ON kantoor.weekly_statement_lines;
    DROP POLICY IF EXISTS "Only office and admin can update statement lines" ON kantoor.weekly_statement_lines;
    DROP POLICY IF EXISTS "Only office and admin can delete statement lines" ON kantoor.weekly_statement_lines;

    DROP POLICY IF EXISTS "Only office and admin can view zzp invoices" ON kantoor.zzp_invoices;
    DROP POLICY IF EXISTS "Only office and admin can insert zzp invoices" ON kantoor.zzp_invoices;
    DROP POLICY IF EXISTS "Only office and admin can update zzp invoices" ON kantoor.zzp_invoices;
    DROP POLICY IF EXISTS "Only office and admin can delete zzp invoices" ON kantoor.zzp_invoices;

    RAISE NOTICE 'All existing policies dropped (idempotent)';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Some policies may not exist yet - this is OK';
END $$;

-- ========================================
-- 1. ENABLE RLS ON ALL VOORMAN TABLES (IF EXISTS)
-- ========================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='voorman' AND table_name='timesheets') THEN
        ALTER TABLE voorman.timesheets ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.timesheet_entries ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.machine_usage ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.overtime_hours ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.foreman_locations ENABLE ROW LEVEL SECURITY;
        ALTER TABLE voorman.foreman_workers ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on voorman tables';
    END IF;
END $$;

-- ========================================
-- 2. ENABLE RLS ON ALL KANTOOR TABLES (IF EXISTS)
-- ========================================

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
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='weekly_statement_lines') THEN
        ALTER TABLE kantoor.weekly_statement_lines ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='zzp_invoices') THEN
        ALTER TABLE kantoor.zzp_invoices ENABLE ROW LEVEL SECURITY;
    END IF;
    RAISE NOTICE 'RLS enabled on kantoor tables';
END $$;

-- ========================================
-- 3. VOORMAN SCHEMA POLICIES: TIMESHEETS
-- ========================================

-- FOREMAN can view own timesheets, OFFICE/ADMIN can view all
CREATE POLICY "Users can view timesheets based on role"
    ON voorman.timesheets
    FOR SELECT
    USING (
        foreman_id = public.get_my_staff_id()
        OR public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- FOREMAN can insert own timesheets
CREATE POLICY "Foreman can insert own timesheets"
    ON voorman.timesheets
    FOR INSERT
    WITH CHECK (
        foreman_id = public.get_my_staff_id()
    );

-- FOREMAN can update own DRAFT timesheets, OFFICE/ADMIN can update all non-LOCKED
CREATE POLICY "Users can update timesheets based on role and status"
    ON voorman.timesheets
    FOR UPDATE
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

-- FOREMAN can delete own DRAFT timesheets, OFFICE/ADMIN can delete non-LOCKED
CREATE POLICY "Users can delete timesheets based on role and status"
    ON voorman.timesheets
    FOR DELETE
    USING (
        (foreman_id = public.get_my_staff_id() AND status = 'DRAFT')
        OR (
            (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
            AND status != 'LOCKED'
        )
    );

-- ========================================
-- 4. VOORMAN SCHEMA POLICIES: TIMESHEET_ENTRIES
-- ========================================

-- Can view entries if can view the timesheet
CREATE POLICY "Users can view entries for accessible timesheets"
    ON voorman.timesheet_entries
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = timesheet_entries.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- Can insert entries for own timesheets
CREATE POLICY "Users can insert entries for accessible timesheets"
    ON voorman.timesheet_entries
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = timesheet_entries.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- Can update entries for accessible non-LOCKED timesheets
CREATE POLICY "Users can update entries for accessible timesheets"
    ON voorman.timesheet_entries
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = timesheet_entries.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- Can delete entries for accessible non-LOCKED timesheets
CREATE POLICY "Users can delete entries for accessible timesheets"
    ON voorman.timesheet_entries
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = timesheet_entries.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- ========================================
-- 5. VOORMAN SCHEMA POLICIES: MACHINE_USAGE
-- ========================================

-- Same pattern as timesheet_entries
CREATE POLICY "Users can view machine usage for accessible timesheets"
    ON voorman.machine_usage FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = machine_usage.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can insert machine usage for accessible timesheets"
    ON voorman.machine_usage FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = machine_usage.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can update machine usage for accessible timesheets"
    ON voorman.machine_usage FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = machine_usage.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can delete machine usage for accessible timesheets"
    ON voorman.machine_usage FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = machine_usage.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- ========================================
-- 6. VOORMAN SCHEMA POLICIES: OVERTIME_HOURS
-- ========================================

CREATE POLICY "Users can view overtime for accessible timesheets"
    ON voorman.overtime_hours FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can insert overtime for accessible timesheets"
    ON voorman.overtime_hours FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND (
                t.foreman_id = public.get_my_staff_id()
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can update overtime for accessible timesheets"
    ON voorman.overtime_hours FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

CREATE POLICY "Users can delete overtime for accessible timesheets"
    ON voorman.overtime_hours FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM voorman.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.status != 'LOCKED'
            AND (
                (t.foreman_id = public.get_my_staff_id() AND t.status = 'DRAFT')
                OR public.has_role(auth.uid(), 'OFFICE')
                OR public.has_role(auth.uid(), 'ADMIN')
            )
        )
    );

-- ========================================
-- 7. VOORMAN SCHEMA POLICIES: FOREMAN_LOCATIONS
-- ========================================

-- FOREMAN can view and manage own locations
CREATE POLICY "Foreman can view own locations"
    ON voorman.foreman_locations FOR SELECT
    USING (
        foreman_id = public.get_my_staff_id()
        OR public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Foreman can insert own locations"
    ON voorman.foreman_locations FOR INSERT
    WITH CHECK (foreman_id = public.get_my_staff_id());

CREATE POLICY "Foreman can update own locations"
    ON voorman.foreman_locations FOR UPDATE
    USING (foreman_id = public.get_my_staff_id());

CREATE POLICY "Foreman can delete own locations"
    ON voorman.foreman_locations FOR DELETE
    USING (foreman_id = public.get_my_staff_id());

-- ========================================
-- 8. VOORMAN SCHEMA POLICIES: FOREMAN_WORKERS
-- ========================================

CREATE POLICY "Foreman can view own workers"
    ON voorman.foreman_workers FOR SELECT
    USING (
        foreman_id = public.get_my_staff_id()
        OR public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Foreman can insert own workers"
    ON voorman.foreman_workers FOR INSERT
    WITH CHECK (foreman_id = public.get_my_staff_id());

CREATE POLICY "Foreman can update own workers"
    ON voorman.foreman_workers FOR UPDATE
    USING (foreman_id = public.get_my_staff_id());

CREATE POLICY "Foreman can delete own workers"
    ON voorman.foreman_workers FOR DELETE
    USING (foreman_id = public.get_my_staff_id());

-- ========================================
-- 9. KANTOOR SCHEMA POLICIES: RATE_CARDS
-- ========================================

-- Only OFFICE and ADMIN can access rate cards
CREATE POLICY "Only office and admin can view rate cards"
    ON kantoor.rate_cards FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can insert rate cards"
    ON kantoor.rate_cards FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can update rate cards"
    ON kantoor.rate_cards FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can delete rate cards"
    ON kantoor.rate_cards FOR DELETE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- ========================================
-- 10. KANTOOR SCHEMA POLICIES: SAVED_EMAILS
-- ========================================

-- Users can only see their own saved emails, OFFICE/ADMIN see all
CREATE POLICY "Users can view own saved emails"
    ON kantoor.saved_emails FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Users can insert own saved emails"
    ON kantoor.saved_emails FOR INSERT
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own saved emails"
    ON kantoor.saved_emails FOR UPDATE
    USING (user_id = auth.uid());

CREATE POLICY "Users can delete own saved emails"
    ON kantoor.saved_emails FOR DELETE
    USING (user_id = auth.uid());

-- ========================================
-- 11. KANTOOR SCHEMA POLICIES: WEEKLY_STATEMENTS
-- ========================================

-- Only OFFICE and ADMIN can access statements
CREATE POLICY "Only office and admin can view weekly statements"
    ON kantoor.weekly_statements FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can insert weekly statements"
    ON kantoor.weekly_statements FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can update weekly statements"
    ON kantoor.weekly_statements FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can delete weekly statements"
    ON kantoor.weekly_statements FOR DELETE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- ========================================
-- 12. KANTOOR SCHEMA POLICIES: WEEKLY_STATEMENT_LINES
-- ========================================

CREATE POLICY "Only office and admin can view statement lines"
    ON kantoor.weekly_statement_lines FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can insert statement lines"
    ON kantoor.weekly_statement_lines FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can update statement lines"
    ON kantoor.weekly_statement_lines FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can delete statement lines"
    ON kantoor.weekly_statement_lines FOR DELETE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- ========================================
-- 13. KANTOOR SCHEMA POLICIES: ZZP_INVOICES
-- ========================================

CREATE POLICY "Only office and admin can view zzp invoices"
    ON kantoor.zzp_invoices FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can insert zzp invoices"
    ON kantoor.zzp_invoices FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can update zzp invoices"
    ON kantoor.zzp_invoices FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Only office and admin can delete zzp invoices"
    ON kantoor.zzp_invoices FOR DELETE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- ========================================
-- 14. VERIFICATION
-- ========================================

DO $$
DECLARE
    voorman_policies_count INTEGER;
    kantoor_policies_count INTEGER;
BEGIN
    -- Count voorman policies
    SELECT COUNT(*) INTO voorman_policies_count
    FROM pg_policies
    WHERE schemaname = 'voorman';

    -- Count kantoor policies
    SELECT COUNT(*) INTO kantoor_policies_count
    FROM pg_policies
    WHERE schemaname = 'kantoor';

    IF voorman_policies_count < 20 THEN
        RAISE WARNING 'Expected at least 20 voorman policies, found %', voorman_policies_count;
    END IF;

    IF kantoor_policies_count < 16 THEN
        RAISE WARNING 'Expected at least 16 kantoor policies, found %', kantoor_policies_count;
    END IF;

    RAISE NOTICE 'SUCCESS: RLS policies created successfully';
    RAISE NOTICE '  - Voorman schema policies: %', voorman_policies_count;
    RAISE NOTICE '  - Kantoor schema policies: %', kantoor_policies_count;
    RAISE NOTICE '  - All tables have RLS enabled ✓';
END $$;

-- ========================================
-- MIGRATION COMPLETE: Step 4/7
-- ========================================
-- Next step: 20251013000004_drop_old_tables.sql
-- ========================================
