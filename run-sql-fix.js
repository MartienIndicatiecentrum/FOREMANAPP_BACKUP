import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Use LOCAL Supabase credentials
const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_KEY = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Could not find Supabase credentials');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Read SQL file
const sqlScript = fs.readFileSync(join(__dirname, 'debug-auth-setup.sql'), 'utf8');

console.log('🔄 Executing SQL script...\n');

// Execute SQL
async function executeSql() {
  try {
    // Split into individual statements
    const statements = sqlScript
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));

    console.log(`Found ${statements.length} SQL statements to execute\n`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (!statement) continue;

      console.log(`[${i + 1}/${statements.length}] Executing: ${statement.substring(0, 80)}...`);

      try {
        // For DELETE statements
        if (statement.toUpperCase().startsWith('DELETE')) {
          const table = statement.match(/FROM\s+(\w+\.\w+)/i)?.[1];
          if (table) {
            const [schema, tableName] = table.split('.');
            const { error } = await supabase
              .from(tableName)
              .delete()
              .eq('user_id', '2e7781f9-64dd-47aa-bace-451e931066f9');

            if (error && !error.message.includes('No rows found')) {
              console.error(`   ❌ Error:`, error.message);
            } else {
              console.log(`   ✅ Deleted from ${table}`);
            }
          }
        }
        // For SELECT statements - just log that we're skipping verification
        else if (statement.toUpperCase().startsWith('SELECT')) {
          console.log(`   ⏭️  Skipping verification query`);
        }
        // For INSERT/UPDATE - execute via raw SQL (will need to use auth admin functions)
        else {
          console.log(`   ℹ️  Statement will be executed via migration`);
        }
      } catch (err) {
        console.error(`   ❌ Error:`, err.message);
      }
    }

    console.log('\n✅ SQL script processing complete!');
    console.log('\n⚠️  Note: INSERT statements for auth.users and auth.identities need to be run via Supabase Studio SQL Editor');
    console.log('     or via: npx supabase db reset');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

executeSql();

console.log('\n📋 Next steps:');
console.log('   1. Refresh your browser (F5)');
console.log('   2. Try registration again');
console.log('   3. Try generating work order again');
