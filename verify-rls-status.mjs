#!/usr/bin/env node
/**
 * Verify RLS Status
 * Check if Row Level Security is enabled or disabled on all tables
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function verifyRLSStatus() {
  console.log('🔍 Checking RLS status on all tables...\n');

  try {
    // Query to check RLS status
    const { data, error } = await supabase.rpc('query', {
      query: `
        SELECT
          schemaname,
          tablename,
          CASE WHEN rowsecurity THEN '🔒 Enabled' ELSE '🔓 Disabled' END as rls_status
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename;
      `
    });

    if (error) {
      // Fallback: Try direct query approach
      console.log('⚠️  Direct query method not available');
      console.log('📝 Please check manually in Supabase dashboard:\n');
      console.log('1. Go to: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi');
      console.log('2. Click SQL Editor');
      console.log('3. Run this query:\n');
      console.log('SELECT schemaname, tablename, rowsecurity as rls_enabled');
      console.log('FROM pg_tables');
      console.log('WHERE schemaname = \'public\'');
      console.log('ORDER BY tablename;\n');
      return;
    }

    console.log('📊 RLS Status Report:\n');
    console.log('─'.repeat(50));

    let enabledCount = 0;
    let disabledCount = 0;

    data.forEach(row => {
      console.log(`${row.rls_status.padEnd(15)} ${row.tablename}`);
      if (row.rls_status.includes('Enabled')) {
        enabledCount++;
      } else {
        disabledCount++;
      }
    });

    console.log('─'.repeat(50));
    console.log(`\n📈 Summary: ${enabledCount} enabled, ${disabledCount} disabled\n`);

    if (disabledCount > 0) {
      console.log('✅ RLS is DISABLED on some/all tables - testing mode active');
      console.log('📝 Run enable-rls-testing.sql to restore security\n');
    } else {
      console.log('🔒 RLS is ENABLED on all tables - security active');
      console.log('📝 Run disable-rls-testing.sql if you need to test without RLS\n');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n📝 Manual verification required in Supabase dashboard');
  }
}

verifyRLSStatus();
