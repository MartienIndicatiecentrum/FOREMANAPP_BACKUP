-- ================================================
-- Performance Optimization: Add Missing Indexes
-- Created: 2025-10-16
-- Purpose: Speed up queries for weekly_statements and related tables
-- ================================================

-- Index for user_roles lookup (used in login)
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id
ON public.user_roles(user_id);

-- Index for weekly_statements by status (used in filtering)
CREATE INDEX IF NOT EXISTS idx_weekly_statements_status
ON kantoor.weekly_statements(status);

-- Index for weekly_statements by year and week (used in ordering)
CREATE INDEX IF NOT EXISTS idx_weekly_statements_year_week
ON kantoor.weekly_statements(year DESC, week_number DESC);

-- Index for weekly_statements by project_id (used in joins)
CREATE INDEX IF NOT EXISTS idx_weekly_statements_project_id
ON kantoor.weekly_statements(project_id);

-- Index for projects by client_id (used in nested joins)
CREATE INDEX IF NOT EXISTS idx_projects_client_id
ON public.projects(client_id);

-- Index for timesheets by status already exists (idx_voorman_timesheets_status)
-- Skipping to avoid duplicate

-- Index for timesheets by foreman_id already exists (idx_voorman_timesheets_foreman)
-- Skipping to avoid duplicate

-- Index for timesheet_entries by timesheet_id (used in joins)
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_timesheet_id
ON voorman.timesheet_entries(timesheet_id);

-- Composite index for efficient weekly statement queries
CREATE INDEX IF NOT EXISTS idx_weekly_statements_composite
ON kantoor.weekly_statements(status, year DESC, week_number DESC, project_id);

-- ================================================
-- Verify Indexes Created
-- ================================================
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE indexname LIKE 'idx_%'
  AND schemaname IN ('public', 'voorman', 'kantoor')
ORDER BY schemaname, tablename, indexname;
