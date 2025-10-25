#!/usr/bin/env node
/**
 * Apply disable-rls-testing.sql to cloud Supabase
 * This script disables RLS on all tables for testing purposes
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { readFileSync } from 'fs';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables: VITE_SUPABASE_URL or VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyDisableRLS() {
  console.log('🚀 Disabling RLS on all tables...\n');
  console.log('⚠️  WARNING: This removes Row Level Security protection!');
  console.log('⚠️  Only use in development/testing environments!\n');

  try {
    // Read the SQL file
    const sql = readFileSync('disable-rls-testing.sql', 'utf-8');

    // Split into individual statements (filter out comments and empty lines)
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--') && !s.startsWith('/*'));

    console.log(`📋 Found ${statements.length} SQL statements to execute\n`);

    let successCount = 0;
    let errorCount = 0;

    for (const statement of statements) {
      if (!statement) continue;

      // Show what we're executing (truncated)
      const preview = statement.substring(0, 60).replace(/\n/g, ' ');
      console.log(`Executing: ${preview}...`);

      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement });

        if (error) {
          // Try direct execution as fallback
          const { error: directError } = await supabase.from('_sql').select(statement);
          if (directError) {
            console.error(`  ❌ Error: ${directError.message}`);
            errorCount++;
          } else {
            console.log('  ✅ Success');
            successCount++;
          }
        } else {
          console.log('  ✅ Success');
          successCount++;
        }
      } catch (err) {
        console.error(`  ❌ Error: ${err.message}`);
        errorCount++;
      }
    }

    console.log(`\n📊 Results: ${successCount} successful, ${errorCount} errors`);

    if (errorCount === 0) {
      console.log('\n🎉 RLS DISABLED on all tables!');
      console.log('📝 You can now test without RLS restrictions');
      console.log('📝 Run: node apply-enable-rls.mjs to restore RLS\n');
    } else {
      console.log('\n⚠️  Some statements failed. You may need to run the SQL manually in Supabase dashboard.');
      console.log('📝 Go to: SQL Editor in Supabase dashboard');
      console.log('📝 Copy contents of disable-rls-testing.sql and execute\n');
    }

  } catch (error) {
    console.error('\n❌ Failed to apply RLS disable:', error.message);
    console.log('\n📝 Manual instructions:');
    console.log('1. Open Supabase dashboard: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi');
    console.log('2. Go to SQL Editor');
    console.log('3. Copy and paste contents of disable-rls-testing.sql');
    console.log('4. Click "Run"\n');
    process.exit(1);
  }
}

// Run the script
applyDisableRLS();
