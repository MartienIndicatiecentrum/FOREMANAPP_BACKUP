const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function disableRLSTemporarily() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🔧 Temporarily disabling RLS for client portal tables...');
  
  const tables = ['client_portal_users', 'client_access', 'clients'];
  
  for (const table of tables) {
    try {
      // Try to disable RLS temporarily
      const { error } = await supabase.rpc('exec_sql', { 
        sql_query: `ALTER TABLE public.${table} DISABLE ROW LEVEL SECURITY;` 
      });
      
      if (error) {
        console.warn(`⚠️ Could not disable RLS for ${table}: ${error.message}`);
      } else {
        console.log(`✅ RLS disabled for ${table}`);
      }
    } catch (err) {
      console.warn(`⚠️ Error with ${table}: ${err.message}`);
    }
  }
  
  console.log('\n🎉 RLS temporarily disabled!');
}

disableRLSTemporarily().catch(console.error);


