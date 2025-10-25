import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Use direct credentials
const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczMjE0MjQwMCwiZXhwIjoyMDQ3NzE4NDAwfQ.YourServiceRoleKeyHere';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Could not find Supabase credentials');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Read SQL file
const sqlScript = fs.readFileSync(join(__dirname, 'fix_complete.sql'), 'utf8');

console.log('🔄 Executing SQL script...\n');

// Execute SQL statements one by one
const statements = sqlScript
  .split(';')
  .map(s => s.trim())
  .filter(s => s && !s.startsWith('--'));

for (const statement of statements) {
  if (statement) {
    console.log(`Executing: ${statement.substring(0, 60)}...`);
    try {
      const { error: stmtError } = await supabase.rpc('exec', { sql: statement });
      if (stmtError) {
        console.error(`❌ Error:`, stmtError.message);
      } else {
        console.log(`✅ Success`);
      }
    } catch (error) {
      console.error(`❌ Error executing statement:`, error.message);
    }
  }
}

console.log('\n✅ SQL script execution completed!');
console.log('\n📋 Next steps:');
console.log('   1. Refresh your browser (F5)');
console.log('   2. Try registration again');
console.log('   3. Try generating work order again');
