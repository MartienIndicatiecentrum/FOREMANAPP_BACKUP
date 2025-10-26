# RLS Policies Backup Instructions

## Step 1: Query Current Policies

Run this query in Supabase SQL Editor:

```sql
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

## Step 2: Check RLS Status

```sql
SELECT
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

## Step 3: Generate Policy Recreation Script

For each policy found, generate:

```sql
-- Enable RLS
ALTER TABLE [table_name] ENABLE ROW LEVEL SECURITY;

-- Create Policy
CREATE POLICY [policy_name] ON [table_name]
  FOR [cmd]
  TO [roles]
  USING ([qual]);
```

## Current Project RLS Status

Based on migrations, we know these tables have RLS:
- profiles
- user_roles
- clients
- client_access
- projects
- timesheets
- timesheet_entries
- overtime_hours
- machine_usage
- weekly_statements
- work_orders

## Backup Location
- File: supabase/backups/full_backup_2025-10-26_11-51-37/rls_policies_manual.md
