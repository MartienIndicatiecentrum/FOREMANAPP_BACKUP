-- ============================================================================
-- Create Office View in Public Schema
-- ============================================================================
-- Purpose: Provide read-only view of all timesheets for OFFICE/ADMIN users
-- Access: Exposed in public schema for easy frontend access
-- RLS: Protected by RLS policies (only OFFICE/ADMIN can SELECT)
-- ============================================================================

-- Drop existing view if exists
DROP VIEW IF EXISTS public.v_timesheets;

-- Create optimized view with all necessary joins
CREATE VIEW public.v_timesheets AS
SELECT
  t.id,
  t.date,
  t.status,
  t.notes,
  t.created_at,
  t.updated_at,
  t.submitted_at,
  -- Foreman info
  t.foreman_id,
  s.full_name AS foreman_name,
  s.email AS foreman_email,
  -- Location info
  t.location_id,
  l.name AS location_name,
  l.address AS location_address,
  -- Project info
  p.id AS project_id,
  p.name AS project_name,
  p.code AS project_code,
  -- Client info
  c.id AS client_id,
  c.name AS client_name,
  c.kvk AS client_kvk,
  -- Entry counts (aggregated)
  (SELECT COUNT(*) FROM public.timesheet_entries te WHERE te.timesheet_id = t.id) AS entry_count,
  (SELECT COUNT(*) FROM public.machine_usage mu WHERE mu.timesheet_id = t.id) AS machine_count,
  -- Total hours (aggregated)
  (SELECT COALESCE(SUM(te.hours_decimal), 0) FROM public.timesheet_entries te WHERE te.timesheet_id = t.id) AS total_hours
FROM public.timesheets t
INNER JOIN public.staff s ON s.id = t.foreman_id
INNER JOIN public.locations l ON l.id = t.location_id
INNER JOIN public.projects p ON p.id = l.project_id
INNER JOIN public.clients c ON c.id = p.client_id;

-- Add helpful comment
COMMENT ON VIEW public.v_timesheets IS 'Office view: All timesheets with complete hierarchical information. Access restricted to OFFICE and ADMIN roles via RLS.';

-- Grant SELECT to authenticated users (RLS will filter based on role)
GRANT SELECT ON public.v_timesheets TO authenticated;

-- ============================================================================
-- Create RLS Policy for View
-- ============================================================================
-- Note: Views in PostgreSQL use the security context of the underlying tables
-- The timesheets table already has RLS policies that allow OFFICE/ADMIN to see all rows
-- This view will respect those policies automatically

-- However, we can create an explicit policy for clarity:
-- First, enable RLS on the view's base table if not already enabled
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;

-- Verify existing policies
DO $$
BEGIN
  -- Check if office policy exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'timesheets'
    AND policyname = 'ts_select_office_admin'
  ) THEN
    -- Create policy for OFFICE/ADMIN to see all timesheets
    CREATE POLICY ts_select_office_admin ON public.timesheets
      FOR SELECT TO authenticated
      USING (
        public.has_role(auth.uid(), 'OFFICE'::app_role)
        OR public.has_role(auth.uid(), 'ADMIN'::app_role)
      );
  END IF;
END $$;

-- ============================================================================
-- Create Indexes for Performance
-- ============================================================================

-- Index on date for sorting (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_timesheets_date
  ON public.timesheets (date DESC);

-- Index on status for filtering
CREATE INDEX IF NOT EXISTS idx_timesheets_status
  ON public.timesheets (status);

-- Index on foreman_id for filtering (both foremanand office queries)
CREATE INDEX IF NOT EXISTS idx_timesheets_foreman_id
  ON public.timesheets (foreman_id);

-- Composite index for common office queries (status + date)
CREATE INDEX IF NOT EXISTS idx_timesheets_status_date
  ON public.timesheets (status, date DESC);

-- Index on location_id for project-based filtering
CREATE INDEX IF NOT EXISTS idx_timesheets_location_id
  ON public.timesheets (location_id);

-- ============================================================================
-- Test Queries
-- ============================================================================

-- Test 1: View returns data
-- SELECT COUNT(*) FROM public.v_timesheets;

-- Test 2: View respects RLS (run as OFFICE user)
-- SELECT * FROM public.v_timesheets LIMIT 10;

-- Test 3: View respects RLS (run as FOREMAN user - should return only own)
-- SELECT * FROM public.v_timesheets WHERE foreman_id = public.get_my_staff_id();

-- Test 4: Performance check
-- EXPLAIN ANALYZE SELECT * FROM public.v_timesheets ORDER BY date DESC LIMIT 100;

-- ============================================================================
-- Verification Script
-- ============================================================================

-- Run this to verify the view is set up correctly:
/*
SELECT
  'view_exists' AS check_type,
  EXISTS (
    SELECT 1 FROM information_schema.views
    WHERE table_schema = 'public'
    AND table_name = 'v_timesheets'
  ) AS result;

SELECT
  'view_has_grant' AS check_type,
  EXISTS (
    SELECT 1 FROM information_schema.table_privileges
    WHERE table_schema = 'public'
    AND table_name = 'v_timesheets'
    AND grantee = 'authenticated'
    AND privilege_type = 'SELECT'
  ) AS result;

SELECT
  'indexes_exist' AS check_type,
  COUNT(*) >= 5 AS result
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename = 'timesheets'
AND indexname LIKE 'idx_timesheets%';
*/

-- ============================================================================
-- Rollback Script (if needed)
-- ============================================================================
/*
DROP VIEW IF EXISTS public.v_timesheets;
DROP INDEX IF EXISTS idx_timesheets_date;
DROP INDEX IF EXISTS idx_timesheets_status;
DROP INDEX IF EXISTS idx_timesheets_foreman_id;
DROP INDEX IF EXISTS idx_timesheets_status_date;
DROP INDEX IF EXISTS idx_timesheets_location_id;
*/
