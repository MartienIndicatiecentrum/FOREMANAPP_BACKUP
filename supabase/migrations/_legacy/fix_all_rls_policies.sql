-- ============================================================================
-- COMPREHENSIVE RLS POLICY FIX FOR ALL TABLES
-- ============================================================================
-- This fixes 12 tables that have RLS enabled but no policies
-- Execute this entire file in Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. TIMESHEETS TABLE
-- Core table for daily work reports by foremen
-- ============================================================================

DROP POLICY IF EXISTS "Users can read timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can insert timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Office and Admin can update timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Admin can delete timesheets" ON public.timesheets;

CREATE POLICY "Users can read timesheets"
ON public.timesheets FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can insert timesheets"
ON public.timesheets FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update timesheets"
ON public.timesheets FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete timesheets"
ON public.timesheets FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 2. TIMESHEET_ENTRIES TABLE
-- Individual worker entries within timesheets
-- ============================================================================

DROP POLICY IF EXISTS "Users can read timesheet_entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Users can insert timesheet_entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Office and Admin can update timesheet_entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Admin can delete timesheet_entries" ON public.timesheet_entries;

CREATE POLICY "Users can read timesheet_entries"
ON public.timesheet_entries FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can insert timesheet_entries"
ON public.timesheet_entries FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update timesheet_entries"
ON public.timesheet_entries FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete timesheet_entries"
ON public.timesheet_entries FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 3. MACHINE_USAGE TABLE
-- Equipment/machinery usage tracking
-- ============================================================================

DROP POLICY IF EXISTS "Users can read machine_usage" ON public.machine_usage;
DROP POLICY IF EXISTS "Users can insert machine_usage" ON public.machine_usage;
DROP POLICY IF EXISTS "Office and Admin can update machine_usage" ON public.machine_usage;
DROP POLICY IF EXISTS "Admin can delete machine_usage" ON public.machine_usage;

CREATE POLICY "Users can read machine_usage"
ON public.machine_usage FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can insert machine_usage"
ON public.machine_usage FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update machine_usage"
ON public.machine_usage FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete machine_usage"
ON public.machine_usage FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 4. OVERTIME_HOURS TABLE
-- Overtime tracking for workers
-- ============================================================================

DROP POLICY IF EXISTS "Users can read overtime_hours" ON public.overtime_hours;
DROP POLICY IF EXISTS "Users can insert overtime_hours" ON public.overtime_hours;
DROP POLICY IF EXISTS "Office and Admin can update overtime_hours" ON public.overtime_hours;
DROP POLICY IF EXISTS "Admin can delete overtime_hours" ON public.overtime_hours;

CREATE POLICY "Users can read overtime_hours"
ON public.overtime_hours FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can insert overtime_hours"
ON public.overtime_hours FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update overtime_hours"
ON public.overtime_hours FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete overtime_hours"
ON public.overtime_hours FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 5. WEEKLY_STATEMENTS TABLE
-- Weekly financial statements for clients
-- ============================================================================

DROP POLICY IF EXISTS "Office can read weekly_statements" ON public.weekly_statements;
DROP POLICY IF EXISTS "Office can insert weekly_statements" ON public.weekly_statements;
DROP POLICY IF EXISTS "Office and Admin can update weekly_statements" ON public.weekly_statements;
DROP POLICY IF EXISTS "Admin can delete weekly_statements" ON public.weekly_statements;

CREATE POLICY "Office can read weekly_statements"
ON public.weekly_statements FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office can insert weekly_statements"
ON public.weekly_statements FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update weekly_statements"
ON public.weekly_statements FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete weekly_statements"
ON public.weekly_statements FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 6. RATE_CARDS TABLE
-- Hourly rates and pricing information
-- ============================================================================

DROP POLICY IF EXISTS "Users can read rate_cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Office can insert rate_cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Office and Admin can update rate_cards" ON public.rate_cards;
DROP POLICY IF EXISTS "Admin can delete rate_cards" ON public.rate_cards;

CREATE POLICY "Users can read rate_cards"
ON public.rate_cards FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office can insert rate_cards"
ON public.rate_cards FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update rate_cards"
ON public.rate_cards FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete rate_cards"
ON public.rate_cards FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 7. PDF_CONFIGURATION TABLE
-- PDF generation settings and templates
-- ============================================================================

DROP POLICY IF EXISTS "Users can read pdf_configuration" ON public.pdf_configuration;
DROP POLICY IF EXISTS "Office can insert pdf_configuration" ON public.pdf_configuration;
DROP POLICY IF EXISTS "Office and Admin can update pdf_configuration" ON public.pdf_configuration;
DROP POLICY IF EXISTS "Admin can delete pdf_configuration" ON public.pdf_configuration;

CREATE POLICY "Users can read pdf_configuration"
ON public.pdf_configuration FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office can insert pdf_configuration"
ON public.pdf_configuration FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update pdf_configuration"
ON public.pdf_configuration FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete pdf_configuration"
ON public.pdf_configuration FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 8. SAVED_EMAILS TABLE
-- Email history and templates
-- ============================================================================

DROP POLICY IF EXISTS "Office can read saved_emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Office can insert saved_emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Office and Admin can update saved_emails" ON public.saved_emails;
DROP POLICY IF EXISTS "Admin can delete saved_emails" ON public.saved_emails;

CREATE POLICY "Office can read saved_emails"
ON public.saved_emails FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office can insert saved_emails"
ON public.saved_emails FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update saved_emails"
ON public.saved_emails FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete saved_emails"
ON public.saved_emails FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 9. WORK_ORDER_SIGNATURES TABLE
-- Digital signatures for work orders
-- ============================================================================

DROP POLICY IF EXISTS "Office can read work_order_signatures" ON public.work_order_signatures;
DROP POLICY IF EXISTS "Office can insert work_order_signatures" ON public.work_order_signatures;
DROP POLICY IF EXISTS "Office and Admin can update work_order_signatures" ON public.work_order_signatures;
DROP POLICY IF EXISTS "Admin can delete work_order_signatures" ON public.work_order_signatures;

CREATE POLICY "Office can read work_order_signatures"
ON public.work_order_signatures FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office can insert work_order_signatures"
ON public.work_order_signatures FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Office and Admin can update work_order_signatures"
ON public.work_order_signatures FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can delete work_order_signatures"
ON public.work_order_signatures FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 10. CLIENT_PORTAL_USERS TABLE
-- Client portal user accounts
-- ============================================================================

DROP POLICY IF EXISTS "Admin can read client_portal_users" ON public.client_portal_users;
DROP POLICY IF EXISTS "Admin can insert client_portal_users" ON public.client_portal_users;
DROP POLICY IF EXISTS "Admin can update client_portal_users" ON public.client_portal_users;
DROP POLICY IF EXISTS "Admin can delete client_portal_users" ON public.client_portal_users;
DROP POLICY IF EXISTS "Users can read own client_portal_user" ON public.client_portal_users;

CREATE POLICY "Admin can read client_portal_users"
ON public.client_portal_users FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can read own client_portal_user"
ON public.client_portal_users FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admin can insert client_portal_users"
ON public.client_portal_users FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can update client_portal_users"
ON public.client_portal_users FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can delete client_portal_users"
ON public.client_portal_users FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 11. CLIENT_ACCESS TABLE
-- Mapping between clients and portal access
-- ============================================================================

DROP POLICY IF EXISTS "Admin can read client_access" ON public.client_access;
DROP POLICY IF EXISTS "Admin can insert client_access" ON public.client_access;
DROP POLICY IF EXISTS "Admin can update client_access" ON public.client_access;
DROP POLICY IF EXISTS "Admin can delete client_access" ON public.client_access;

CREATE POLICY "Admin can read client_access"
ON public.client_access FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Admin can insert client_access"
ON public.client_access FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can update client_access"
ON public.client_access FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can delete client_access"
ON public.client_access FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- 12. USER_CLIENT_ACCESS TABLE
-- Direct user-to-client access mapping
-- ============================================================================

DROP POLICY IF EXISTS "Admin can read user_client_access" ON public.user_client_access;
DROP POLICY IF EXISTS "Admin can insert user_client_access" ON public.user_client_access;
DROP POLICY IF EXISTS "Admin can update user_client_access" ON public.user_client_access;
DROP POLICY IF EXISTS "Admin can delete user_client_access" ON public.user_client_access;
DROP POLICY IF EXISTS "Users can read own client access" ON public.user_client_access;

CREATE POLICY "Admin can read user_client_access"
ON public.user_client_access FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

CREATE POLICY "Users can read own client access"
ON public.user_client_access FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admin can insert user_client_access"
ON public.user_client_access FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can update user_client_access"
ON public.user_client_access FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

CREATE POLICY "Admin can delete user_client_access"
ON public.user_client_access FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- ============================================================================
-- VERIFICATION QUERIES
-- Run these after executing all policies to confirm success
-- ============================================================================

-- Count policies per table
SELECT
  tablename,
  COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
  'timesheets', 'timesheet_entries', 'machine_usage', 'overtime_hours',
  'weekly_statements', 'rate_cards', 'pdf_configuration', 'saved_emails',
  'work_order_signatures', 'client_portal_users', 'client_access', 'user_client_access'
)
GROUP BY tablename
ORDER BY tablename;

-- Check for any remaining tables with RLS but no policies
SELECT
  t.tablename,
  t.rowsecurity as rls_enabled,
  COUNT(p.policyname) as policy_count
FROM pg_tables t
LEFT JOIN pg_policies p ON p.tablename = t.tablename AND p.schemaname = t.schemaname
WHERE t.schemaname = 'public'
AND t.rowsecurity = true
GROUP BY t.tablename, t.rowsecurity
HAVING COUNT(p.policyname) = 0
ORDER BY t.tablename;
