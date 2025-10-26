import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { join } from 'path';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const BACKUP_DIR = `supabase/backups/full_backup_2025-10-26_11-51-37`;

async function backupRLSPolicies() {
  console.log('🔒 Backing up RLS policies...\n');

  try {
    // Query to get all RLS policies
    const { data: policies, error } = await supabase.rpc('get_rls_policies', {}, {
      // Use raw SQL query
      get: true
    }).select();

    // If RPC doesn't exist, use direct SQL query via connection
    // Let's try a different approach - query pg_policies
    const { data, error: policyError } = await supabase
      .from('pg_policies')
      .select('*');

    if (policyError) {
      console.log('⚠️  Cannot query pg_policies directly, using SQL approach...\n');

      // Generate SQL to extract policies
      const sqlQuery = `
-- Query to get all RLS policies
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

-- Query to check if RLS is enabled
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
`;

      const sqlPath = join(BACKUP_DIR, 'query_rls_policies.sql');
      writeFileSync(sqlPath, sqlQuery);
      console.log('✅ Created SQL query file: query_rls_policies.sql');
      console.log('   Run this query in Supabase SQL Editor to get policies\n');

      // Generate manual backup instructions
      const instructions = `# RLS Policies Backup Instructions

## Step 1: Query Current Policies

Run this query in Supabase SQL Editor:

\`\`\`sql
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
\`\`\`

## Step 2: Check RLS Status

\`\`\`sql
SELECT
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
\`\`\`

## Step 3: Generate Policy Recreation Script

For each policy found, generate:

\`\`\`sql
-- Enable RLS
ALTER TABLE [table_name] ENABLE ROW LEVEL SECURITY;

-- Create Policy
CREATE POLICY [policy_name] ON [table_name]
  FOR [cmd]
  TO [roles]
  USING ([qual]);
\`\`\`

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
- File: ${BACKUP_DIR}/rls_policies_manual.md
`;

      const instructionsPath = join(BACKUP_DIR, 'rls_policies_manual.md');
      writeFileSync(instructionsPath, instructions);
      console.log('✅ Created: rls_policies_manual.md');

    } else {
      console.log(`✅ Found ${data.length} policies`);

      const policiesPath = join(BACKUP_DIR, 'rls_policies.json');
      writeFileSync(policiesPath, JSON.stringify(data, null, 2));
      console.log(`✅ Saved: rls_policies.json`);
    }

  } catch (err) {
    console.error('❌ Error backing up policies:', err.message);
  }

  console.log('\n✨ RLS policy backup instructions created!\n');
}

backupRLSPolicies();
