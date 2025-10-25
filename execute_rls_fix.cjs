const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function fixClientPortalRLS() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🔧 Fixing client portal RLS policies...');
  
  // Read the SQL file
  const sqlContent = fs.readFileSync('fix_client_portal_rls.sql', 'utf8');
  
  // Split into individual statements
  const statements = sqlContent
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
  
  console.log(`📝 Found ${statements.length} SQL statements to execute`);
  
  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];
    if (statement.trim()) {
      console.log(`\n🔄 Executing statement ${i + 1}:`);
      console.log(statement.substring(0, 100) + '...');
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement });
        if (error) {
          console.warn(`⚠️ Statement ${i + 1} failed: ${error.message}`);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      } catch (err) {
        console.warn(`⚠️ Statement ${i + 1} error: ${err.message}`);
      }
    }
  }
  
  console.log('\n🎉 RLS policy fix completed!');
}

fixClientPortalRLS().catch(console.error);


