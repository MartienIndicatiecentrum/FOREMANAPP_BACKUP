/**
 * Execute RLS policy fixes for clients table
 */
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

// Create Supabase client with service role key for admin access
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function executeRLSFix() {
  console.log('📄 Reading SQL file...\n');

  const sqlPath = path.join(__dirname, 'supabase', 'migrations', 'fix_clients_rls_policies.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  console.log('✅ SQL file loaded');
  console.log(`   File: fix_clients_rls_policies.sql`);
  console.log(`   Size: ${(sql.length / 1024).toFixed(2)} KB\n`);

  console.log('🔧 Executing RLS policy fixes...\n');

  try {
    // Split SQL into individual statements
    const statements = sql
      .split(/;[\s\n]/)
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.match(/^--/));

    console.log(`   Found ${statements.length} SQL statements\n`);

    let executed = 0;
    let failed = 0;

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];

      // Skip SELECT statements (they're just for verification)
      if (stmt.toUpperCase().startsWith('SELECT')) {
        console.log(`   ℹ️  Skipping SELECT statement ${i + 1}`);
        continue;
      }

      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: stmt + ';' });

        if (error) {
          // Try direct execution as fallback
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/query`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({ query: stmt + ';' })
          });

          if (!response.ok) {
            failed++;
            console.log(`   ⚠️  Statement ${i + 1} failed (may already exist)`);
          } else {
            executed++;
            console.log(`   ✅ Executed statement ${i + 1}`);
          }
        } else {
          executed++;
          console.log(`   ✅ Executed statement ${i + 1}`);
        }
      } catch (err) {
        failed++;
        console.log(`   ⚠️  Statement ${i + 1} error:`, err.message);
      }
    }

    console.log(`\n📊 Execution Summary:`);
    console.log(`   Executed: ${executed}/${statements.length}`);
    console.log(`   Failed/Skipped: ${failed}/${statements.length}\n`);

    // Verify policies were created
    console.log('🔍 Verifying RLS policies...\n');

    const { data: policies, error: policiesError } = await supabase
      .from('pg_policies')
      .select('policyname, cmd')
      .eq('tablename', 'clients');

    if (policiesError) {
      console.log('⚠️  Could not verify policies:', policiesError.message);
    } else if (policies && policies.length > 0) {
      console.log('✅ RLS Policies on clients table:');
      policies.forEach(p => {
        console.log(`   - ${p.policyname} (${p.cmd})`);
      });
    } else {
      console.log('⚠️  No policies found on clients table');
    }

    console.log('\n✅ RLS fix execution complete!\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.log('\n💡 Manual execution required:');
    console.log('   1. Open: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql/new');
    console.log('   2. Copy SQL from: supabase/migrations/fix_clients_rls_policies.sql');
    console.log('   3. Paste and Run in SQL Editor\n');
    process.exit(1);
  }
}

executeRLSFix();
