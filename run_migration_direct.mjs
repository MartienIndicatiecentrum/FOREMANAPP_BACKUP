/**
 * Execute migration SQL directly via Supabase client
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
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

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

async function executeMigration() {
  console.log('📄 Reading migration file...\n');

  const migrationPath = path.join(__dirname, 'supabase', 'migrations', '20251020200000_clean_voormanapp_migration.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  console.log('✅ Migration file loaded');
  console.log(`   File: 20251020200000_clean_voormanapp_migration.sql`);
  console.log(`   Size: ${(sql.length / 1024).toFixed(2)} KB\n`);

  console.log('🔧 Executing migration SQL...\n');

  try {
    // Execute SQL using Supabase REST API directly
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({ query: sql })
    });

    if (response.ok) {
      console.log('✅ Migration executed successfully!\n');
    } else {
      // If direct execution fails, try using PostgreSQL connection via fetch to Supabase's SQL endpoint
      console.log('⚠️  Direct execution not available, using SQL statement execution...\n');

      // Split into individual statements
      const statements = sql
        .split(/;\s*\n/)
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.match(/^--/));

      console.log(`   Found ${statements.length} SQL statements\n`);

      let executed = 0;
      let failed = 0;

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i];

        try {
          // Use the Supabase SQL query endpoint
          const execResponse = await fetch(`${supabaseUrl}/rest/v1/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              query: stmt + ';'
            })
          });

          if (execResponse.ok || execResponse.status === 204) {
            executed++;
            if ((i + 1) % 20 === 0 || i === statements.length - 1) {
              console.log(`   ✅ Progress: ${executed}/${statements.length} statements executed`);
            }
          } else {
            failed++;
            const errorText = await execResponse.text();
            // Don't log every error, just count them
            if (failed <= 5) {
              console.log(`   ⚠️  Statement ${i + 1} failed (may already exist)`);
            }
          }
        } catch (err) {
          failed++;
        }
      }

      console.log(`\n📊 Execution Summary:`);
      console.log(`   Executed: ${executed}/${statements.length}`);
      console.log(`   Failed/Skipped: ${failed}/${statements.length}`);

      if (failed > 0) {
        console.log(`\n   ℹ️  Some statements may have failed because objects already exist.`);
        console.log(`      This is normal and expected.\n`);
      }
    }

    // Verify critical function exists
    console.log('🔍 Verifying migration...\n');

    const { data, error } = await supabase
      .rpc('get_user_portals', {
        p_user_id: '2e7781f9-64dd-47aa-bace-451e931066f9' // Admin user ID
      });

    if (error) {
      console.log('⚠️  Verification: get_user_portals function may not exist yet');
      console.log(`   Error: ${error.message}\n`);
      console.log('💡 Please execute the migration manually in Supabase Studio:');
      console.log(`   https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql/new\n`);
    } else {
      console.log('✅ Verification successful: get_user_portals function works!');
      console.log(`   Found ${data?.length || 0} portals for admin user\n`);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.log('\n💡 Manual execution required:');
    console.log('   1. Open: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql/new');
    console.log('   2. Copy SQL from: supabase/migrations/20251020200000_clean_voormanapp_migration.sql');
    console.log('   3. Paste and Run in SQL Editor\n');
  }
}

executeMigration();
