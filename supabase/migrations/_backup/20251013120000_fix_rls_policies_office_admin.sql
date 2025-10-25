-- ========================================
-- MIGRATION: Fix RLS Policies for OFFICE/ADMIN Roles
-- Created: 2025-10-13 12:00:00
-- Purpose: Add OFFICE and ADMIN role checks to all RLS policies
-- Status: CRITICAL SECURITY FIX
-- ========================================

-- This migration fixes the security issue where OFFICE and ADMIN users
-- cannot access data because RLS policies only check for FOREMAN role.

-- All policies will now check:
-- 1. Is user the FOREMAN (owner)?
-- 2. OR is user OFFICE role?
-- 3. OR is user ADMIN role?

-- ========================================
-- SECTION 1: TIMESHEETS ACCESS
-- ========================================

-- Drop and recreate policies for timesheets
DROP POLICY IF EXISTS "Users can view timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can insert timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can update timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can delete timesheets" ON public.timesheets;

-- SELECT: Foreman sees own, Office/Admin see all
CREATE POLICY "Users can view timesheets" ON public.timesheets
FOR SELECT
USING (
    foreman_id = public.get_my_staff_id()
    OR public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- INSERT: Only foreman can create (office uses different workflow)
CREATE POLICY "Users can insert timesheets" ON public.timesheets
FOR INSERT
WITH CHECK (
    foreman_id = public.get_my_staff_id()
);

-- UPDATE: Foreman can update own DRAFT/SUBMITTED, Office/Admin can update any
CREATE POLICY "Users can update timesheets" ON public.timesheets
FOR UPDATE
USING (
    (foreman_id = public.get_my_staff_id() AND status IN ('DRAFT', 'SUBMITTED'))
    OR public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- DELETE: Only foreman can delete own DRAFT timesheets
CREATE POLICY "Users can delete timesheets" ON public.timesheets
FOR DELETE
USING (
    foreman_id = public.get_my_staff_id()
    AND status = 'DRAFT'
);

-- ========================================
-- SECTION 2: TIMESHEET ENTRIES ACCESS
-- ========================================

DROP POLICY IF EXISTS "Users can view timesheet entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Users can insert timesheet entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Users can update timesheet entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Users can delete timesheet entries" ON public.timesheet_entries;

CREATE POLICY "Users can view timesheet entries" ON public.timesheet_entries
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = timesheet_entries.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can insert timesheet entries" ON public.timesheet_entries
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = timesheet_entries.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
    )
);

CREATE POLICY "Users can update timesheet entries" ON public.timesheet_entries
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = timesheet_entries.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can delete timesheet entries" ON public.timesheet_entries
FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = timesheet_entries.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
        AND t.status = 'DRAFT'
    )
);

-- ========================================
-- SECTION 3: MACHINE USAGE ACCESS
-- ========================================

DROP POLICY IF EXISTS "Users can view machine usage for accessible timesheets" ON public.machine_usage;
DROP POLICY IF EXISTS "Users can insert machine usage for their timesheets" ON public.machine_usage;
DROP POLICY IF EXISTS "Users can update machine usage for their timesheets" ON public.machine_usage;
DROP POLICY IF EXISTS "Users can delete machine usage for their timesheets" ON public.machine_usage;

CREATE POLICY "Users can view machine usage for accessible timesheets" ON public.machine_usage
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = machine_usage.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can insert machine usage for their timesheets" ON public.machine_usage
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = machine_usage.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
    )
);

CREATE POLICY "Users can update machine usage for their timesheets" ON public.machine_usage
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = machine_usage.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can delete machine usage for their timesheets" ON public.machine_usage
FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = machine_usage.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
        AND t.status = 'DRAFT'
    )
);

-- ========================================
-- SECTION 4: OVERTIME HOURS ACCESS
-- ========================================

DROP POLICY IF EXISTS "Users can view overtime hours for accessible timesheets" ON public.overtime_hours;
DROP POLICY IF EXISTS "Users can insert overtime hours for their timesheets" ON public.overtime_hours;
DROP POLICY IF EXISTS "Users can update overtime hours for their timesheets" ON public.overtime_hours;
DROP POLICY IF EXISTS "Users can delete overtime hours for their timesheets" ON public.overtime_hours;

CREATE POLICY "Users can view overtime hours for accessible timesheets" ON public.overtime_hours
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = overtime_hours.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can insert overtime hours for their timesheets" ON public.overtime_hours
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = overtime_hours.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
    )
);

CREATE POLICY "Users can update overtime hours for their timesheets" ON public.overtime_hours
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = overtime_hours.timesheet_id
        AND (
            t.foreman_id = public.get_my_staff_id()
            OR public.has_role(auth.uid(), 'OFFICE')
            OR public.has_role(auth.uid(), 'ADMIN')
        )
    )
);

CREATE POLICY "Users can delete overtime hours for their timesheets" ON public.overtime_hours
FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = overtime_hours.timesheet_id
        AND t.foreman_id = public.get_my_staff_id()
        AND t.status = 'DRAFT'
    )
);

-- ========================================
-- SECTION 5: RATE CARDS ACCESS (OFFICE/ADMIN ONLY)
-- ========================================

DROP POLICY IF EXISTS "Only office and admin can view rate cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Only office and admin can insert rate cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Only office and admin can update rate cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Only office and admin can delete rate cards" ON public.rate_cards;

-- FOREMAN should NEVER see rate cards (confidential pricing)
CREATE POLICY "Only office and admin can view rate cards" ON public.rate_cards
FOR SELECT
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Only office and admin can insert rate cards" ON public.rate_cards
FOR INSERT
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Only office and admin can update rate cards" ON public.rate_cards
FOR UPDATE
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Only office and admin can delete rate cards" ON public.rate_cards
FOR DELETE
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- ========================================
-- SECTION 6: SAVED EMAILS ACCESS
-- ========================================

-- These are already per-user, but let's ensure OFFICE/ADMIN can see all
DROP POLICY IF EXISTS "Users can view own saved emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Users can insert own saved emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Users can update own saved emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Users can delete own saved emails" ON public.saved_emails;

CREATE POLICY "Users can view saved emails" ON public.saved_emails
FOR SELECT
USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Users can insert saved emails" ON public.saved_emails
FOR INSERT
WITH CHECK (
    auth.uid() = user_id
);

CREATE POLICY "Users can update saved emails" ON public.saved_emails
FOR UPDATE
USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Users can delete saved emails" ON public.saved_emails
FOR DELETE
USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- ========================================
-- SECTION 7: STAFF ACCESS
-- ========================================

-- Staff should be viewable by all, but only OFFICE/ADMIN can modify
DROP POLICY IF EXISTS "Users can view staff" ON public.staff;
DROP POLICY IF EXISTS "Users can insert staff" ON public.staff;
DROP POLICY IF EXISTS "Users can update staff" ON public.staff;
DROP POLICY IF EXISTS "Users can delete staff" ON public.staff;

CREATE POLICY "Users can view staff" ON public.staff
FOR SELECT
USING (true); -- All authenticated users can view staff

CREATE POLICY "Users can insert staff" ON public.staff
FOR INSERT
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
    OR public.has_role(auth.uid(), 'FOREMAN') -- Foreman can add staff
);

CREATE POLICY "Users can update staff" ON public.staff
FOR UPDATE
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

CREATE POLICY "Users can delete staff" ON public.staff
FOR DELETE
USING (
    public.has_role(auth.uid(), 'ADMIN') -- Only admin can delete
);

-- ========================================
-- SECTION 8: MASTER DATA ACCESS (READ-ONLY FOR FOREMAN)
-- ========================================

-- Clients
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;
DROP POLICY IF EXISTS "Users can modify clients" ON public.clients;

CREATE POLICY "Users can view clients" ON public.clients
FOR SELECT
USING (true); -- All authenticated users can view

CREATE POLICY "Users can modify clients" ON public.clients
FOR ALL
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- Projects
DROP POLICY IF EXISTS "Users can view projects" ON public.projects;
DROP POLICY IF EXISTS "Users can modify projects" ON public.projects;

CREATE POLICY "Users can view projects" ON public.projects
FOR SELECT
USING (true); -- All authenticated users can view

CREATE POLICY "Users can modify projects" ON public.projects
FOR ALL
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- Locations
DROP POLICY IF EXISTS "Users can view locations" ON public.locations;
DROP POLICY IF EXISTS "Users can modify locations" ON public.locations;

CREATE POLICY "Users can view locations" ON public.locations
FOR SELECT
USING (true); -- All authenticated users can view

CREATE POLICY "Users can modify locations" ON public.locations
FOR ALL
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- Functions
DROP POLICY IF EXISTS "Users can view functions" ON public.functions;
DROP POLICY IF EXISTS "Users can modify functions" ON public.functions;

CREATE POLICY "Users can view functions" ON public.functions
FOR SELECT
USING (true); -- All authenticated users can view

CREATE POLICY "Users can modify functions" ON public.functions
FOR ALL
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- Machines
DROP POLICY IF EXISTS "Users can view machines" ON public.machines;
DROP POLICY IF EXISTS "Users can modify machines" ON public.machines;

CREATE POLICY "Users can view machines" ON public.machines
FOR SELECT
USING (true); -- All authenticated users can view

CREATE POLICY "Users can modify machines" ON public.machines
FOR ALL
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- ========================================
-- VERIFICATION & DOCUMENTATION
-- ========================================

DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    -- Count policies created
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'public';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RLS POLICY MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total RLS policies in public schema: %', policy_count;
    RAISE NOTICE '';
    RAISE NOTICE 'SECURITY MODEL:';
    RAISE NOTICE '- FOREMAN: Can view/edit own timesheets (DRAFT/SUBMITTED)';
    RAISE NOTICE '- OFFICE: Can view/edit ALL timesheets + manage rates';
    RAISE NOTICE '- ADMIN: Full access to everything';
    RAISE NOTICE '';
    RAISE NOTICE 'RATE CARDS: Only OFFICE/ADMIN (confidential)';
    RAISE NOTICE 'MASTER DATA: All can view, OFFICE/ADMIN can modify';
    RAISE NOTICE 'STAFF: All can view, FOREMAN/OFFICE can add, OFFICE/ADMIN can modify';
    RAISE NOTICE '========================================';
END $$;

-- Add comments for documentation
COMMENT ON TABLE public.rate_cards IS 'CONFIDENTIAL: Only accessible by OFFICE and ADMIN roles. Contains pricing information that should never be visible to FOREMAN users.';
COMMENT ON TABLE public.timesheets IS 'FOREMAN can view/edit own timesheets. OFFICE/ADMIN can view/edit all timesheets.';
