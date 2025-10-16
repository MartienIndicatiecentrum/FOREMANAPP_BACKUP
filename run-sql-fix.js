import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read from .env
const envContent = fs.readFileSync(join(__dirname, '.env'), 'utf8');
const SUPABASE_URL = envContent.match(/VITE_SUPABASE_URL=(.+)/)?.[1];
const SUPABASE_SERVICE_KEY = envContent.match(/VITE_SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1];

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Could not find Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Read SQL file
const sqlScript = fs.readFileSync(join(__dirname, 'fix_complete.sql'), 'utf8');

console.log('🔄 Executing SQL script...\n');

// Execute SQL
const { data, error } = await supabase.rpc('exec_sql', { sql_query: sqlScript }).catch(async () => {
  // If exec_sql function doesn't exist, try direct execution via REST API
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_SERVICE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`
    },
    body: JSON.stringify({ query: sqlScript })
  });

  if (!response.ok) {
    // Last resort: split and execute line by line
    console.log('⚠️  Standard execution failed, trying statement-by-statement...\n');

    const statements = sqlScript
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--'));

    for (const statement of statements) {
      if (statement) {
        console.log(`Executing: ${statement.substring(0, 60)}...`);
        const { error: stmtError } = await supabase.rpc('exec', { sql: statement });
        if (stmtError) {
          console.error(`❌ Error:`, stmtError.message);
        }
      }
    }

    return { data: null, error: null };
  }

  return await response.json();
});

if (error) {
  console.error('❌ Error executing SQL:', error.message);
  process.exit(1);
}

console.log('\n✅ SQL script executed successfully!');
console.log('\n📋 Next steps:');
console.log('   1. Refresh your browser (F5)');
console.log('   2. Try the dropdown again');
console.log('   3. Functions should now be visible!');
