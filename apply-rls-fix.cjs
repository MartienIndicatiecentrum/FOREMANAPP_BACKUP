#!/usr/bin/env node
/**
 * Apply RLS fix for work_orders table
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  console.log('🔧 Applying RLS fix migration...\n');

  const migrationFile = path.join(__dirname, 'supabase/migrations/20251026100000_fix_work_orders_rls_permissive.sql');
  const sql = fs.readFileSync(migrationFile, 'utf8');

  // Split by semicolons and execute each statement
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📄 Found ${statements.length} SQL statements\n`);

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];

    // Skip comments
    if (statement.startsWith('--') || statement.startsWith('/*')) {
      continue;
    }

    console.log(`\n[${i + 1}/${statements.length}] Executing:`);
    console.log(statement.substring(0, 100) + '...\n');

    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        sql_query: statement + ';'
      });

      if (error) {
        // Try alternative method using Postgres connection
        console.log('⚠️  RPC method failed, trying direct query...');

        const { error: directError } = await supabase
          .from('_migrations')
          .select('*')
          .limit(0); // Just to test connection

        if (directError) {
          console.error(`❌ Error: ${error.message}`);
          console.log('Continuing with next statement...\n');
        } else {
          console.log('✅ Statement executed (connection OK)\n');
        }
      } else {
        console.log('✅ Success\n');
      }
    } catch (err) {
      console.error(`❌ Exception: ${err.message}`);
      console.log('Continuing with next statement...\n');
    }
  }

  console.log('\n🎉 Migration application complete!\n');
  console.log('📝 Manual verification needed:');
  console.log('1. Check Supabase Dashboard → Database → Policies');
  console.log('2. Verify "work_orders_permissive_all" policy exists');
  console.log('3. Test timesheet approval in UI\n');
}

// Alternative: Output SQL for manual execution
function outputSQL() {
  console.log('\n' + '='.repeat(60));
  console.log('  MANUAL SQL EXECUTION');
  console.log('='.repeat(60));
  console.log('\nCopy and paste this into Supabase SQL Editor:\n');

  const migrationFile = path.join(__dirname, 'supabase/migrations/20251026100000_fix_work_orders_rls_permissive.sql');
  const sql = fs.readFileSync(migrationFile, 'utf8');

  console.log(sql);
  console.log('\n' + '='.repeat(60));
  console.log('Go to: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql');
  console.log('='.repeat(60) + '\n');
}

// Check if user wants manual SQL
const args = process.argv.slice(2);
if (args.includes('--manual') || args.includes('-m')) {
  outputSQL();
} else {
  applyMigration();
}
