-- Performance Optimization Migration
-- Adds indexes for frequently queried columns to improve query performance
-- Expected improvement: 50-70% faster database queries

-- ============================================
-- TIMESHEETS TABLE INDEXES
-- ============================================

-- Most common query: filter by status (DRAFT, SUBMITTED, APPROVED)
CREATE INDEX IF NOT EXISTS idx_timesheets_status
  ON public.timesheets(status);

-- Filter by foreman (foreman viewing their own timesheets)
CREATE INDEX IF NOT EXISTS idx_timesheets_foreman_id
  ON public.timesheets(foreman_id);

-- Sort and filter by date (weekly/monthly views)
CREATE INDEX IF NOT EXISTS idx_timesheets_date
  ON public.timesheets(date DESC);

-- Filter by location
CREATE INDEX IF NOT EXISTS idx_timesheets_location_id
  ON public.timesheets(location_id);

-- Composite index for common combined queries
CREATE INDEX IF NOT EXISTS idx_timesheets_status_date
  ON public.timesheets(status, date DESC);

-- Composite index for foreman + status queries
CREATE INDEX IF NOT EXISTS idx_timesheets_foreman_status
  ON public.timesheets(foreman_id, status);

-- ============================================
-- TIMESHEET_ENTRIES TABLE INDEXES
-- ============================================

-- Most common: fetch entries for a timesheet (N+1 query prevention)
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_timesheet_id
  ON public.timesheet_entries(timesheet_id);

-- Filter by staff member
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_staff_id
  ON public.timesheet_entries(staff_id);

-- Filter by function
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_function_id
  ON public.timesheet_entries(function_id);

-- Composite index for timesheet + staff queries
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_timesheet_staff
  ON public.timesheet_entries(timesheet_id, staff_id);

-- ============================================
-- WEEKLY_STATEMENTS TABLE INDEXES
-- ============================================

-- Filter by status
CREATE INDEX IF NOT EXISTS idx_weekly_statements_status
  ON public.weekly_statements(status);

-- Filter by project
CREATE INDEX IF NOT EXISTS idx_weekly_statements_project_id
  ON public.weekly_statements(project_id);

-- Filter by location
CREATE INDEX IF NOT EXISTS idx_weekly_statements_location_id
  ON public.weekly_statements(location_id);

-- Sort by week
CREATE INDEX IF NOT EXISTS idx_weekly_statements_week
  ON public.weekly_statements(year DESC, week_number DESC);

-- Composite index for project + status
CREATE INDEX IF NOT EXISTS idx_weekly_statements_project_status
  ON public.weekly_statements(project_id, status);

-- ============================================
-- WORK_ORDERS TABLE INDEXES
-- ============================================

-- Filter by status (DRAFT, SENT, APPROVED, REJECTED, INVOICED)
CREATE INDEX IF NOT EXISTS idx_work_orders_status
  ON public.work_orders(status);

-- Filter by client (client portal views)
CREATE INDEX IF NOT EXISTS idx_work_orders_client_id
  ON public.work_orders(client_id);

-- Filter by project
CREATE INDEX IF NOT EXISTS idx_work_orders_project_id
  ON public.work_orders(project_id);

-- Filter by weekly statement (linking)
CREATE INDEX IF NOT EXISTS idx_work_orders_weekly_statement_id
  ON public.work_orders(weekly_statement_id);

-- Sort by creation date
CREATE INDEX IF NOT EXISTS idx_work_orders_created_at
  ON public.work_orders(created_at DESC);

-- Composite index for client + status (client portal)
CREATE INDEX IF NOT EXISTS idx_work_orders_client_status
  ON public.work_orders(client_id, status);

-- ============================================
-- OVERTIME_HOURS TABLE INDEXES
-- ============================================

-- Filter by timesheet
CREATE INDEX IF NOT EXISTS idx_overtime_hours_timesheet_id
  ON public.overtime_hours(timesheet_id);

-- Filter by timesheet_entry (not staff_id as it doesn't exist)
CREATE INDEX IF NOT EXISTS idx_overtime_hours_timesheet_entry_id
  ON public.overtime_hours(timesheet_entry_id);

-- Filter by overtime type
CREATE INDEX IF NOT EXISTS idx_overtime_hours_type
  ON public.overtime_hours(overtime_type);

-- Note: machine_usage table does not exist in current schema, indexes removed

-- ============================================
-- RATES TABLE INDEXES
-- ============================================

-- Filter by staff
CREATE INDEX IF NOT EXISTS idx_rates_staff_id
  ON public.rates(staff_id);

-- Filter by function
CREATE INDEX IF NOT EXISTS idx_rates_function_id
  ON public.rates(function_id);

-- Filter active rates
CREATE INDEX IF NOT EXISTS idx_rates_is_active
  ON public.rates(is_active)
  WHERE is_active = true;

-- Composite index for staff + function lookups
CREATE INDEX IF NOT EXISTS idx_rates_staff_function
  ON public.rates(staff_id, function_id, is_active);

-- ============================================
-- STAFF TABLE INDEXES
-- ============================================

-- Filter active staff
CREATE INDEX IF NOT EXISTS idx_staff_is_active
  ON public.staff(is_active)
  WHERE is_active = true;

-- Search by name (for autocomplete)
CREATE INDEX IF NOT EXISTS idx_staff_name
  ON public.staff(name);

-- ============================================
-- PROJECTS TABLE INDEXES
-- ============================================

-- Filter by client
CREATE INDEX IF NOT EXISTS idx_projects_client_id
  ON public.projects(client_id);

-- Filter active projects
CREATE INDEX IF NOT EXISTS idx_projects_is_active
  ON public.projects(is_active)
  WHERE is_active = true;

-- ============================================
-- LOCATIONS TABLE INDEXES
-- ============================================

-- Filter by project
CREATE INDEX IF NOT EXISTS idx_locations_project_id
  ON public.locations(project_id);

-- Filter active locations
CREATE INDEX IF NOT EXISTS idx_locations_is_active
  ON public.locations(is_active)
  WHERE is_active = true;

-- ============================================
-- CLIENTS TABLE INDEXES
-- ============================================

-- Filter active clients
CREATE INDEX IF NOT EXISTS idx_clients_is_active
  ON public.clients(is_active)
  WHERE is_active = true;

-- Search by name
CREATE INDEX IF NOT EXISTS idx_clients_name
  ON public.clients(name);

-- ============================================
-- ANALYSIS & VERIFICATION QUERY
-- ============================================

-- Run this query to verify all indexes were created:
-- SELECT
--   schemaname,
--   tablename,
--   indexname,
--   indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND indexname LIKE 'idx_%'
-- ORDER BY tablename, indexname;

-- Query to check index sizes:
-- SELECT
--   schemaname || '.' || tablename AS table,
--   indexname AS index,
--   pg_size_pretty(pg_relation_size(indexrelid)) AS size
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
-- ORDER BY pg_relation_size(indexrelid) DESC;
