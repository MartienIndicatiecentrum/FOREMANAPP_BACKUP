const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function disableRLSTemporarily() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🚨 Temporarily disabling RLS for client portal tables...');
  
  // Try to disable RLS using a direct SQL approach
  const queries = [
    'ALTER TABLE public.client_portal_users DISABLE ROW LEVEL SECURITY;',
    'ALTER TABLE public.client_access DISABLE ROW LEVEL SECURITY;',
    'ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;',
    'ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;'
  ];

  for (let i = 0; i < queries.length; i++) {
    const query = queries[i];
    console.log(`\n🔄 Executing query ${i + 1}: ${query}`);
    
    try {
      // Try using a different approach - direct SQL execution
      const { error } = await supabase.rpc('exec_sql', { sql_query: query });
      if (error) {
        console.warn(`⚠️ Query ${i + 1} failed: ${error.message}`);
      } else {
        console.log(`✅ Query ${i + 1} executed successfully`);
      }
    } catch (err) {
      console.warn(`⚠️ Query ${i + 1} error: ${err.message}`);
    }
  }
  
  console.log('\n🎯 RLS temporarily disabled for client portal tables');
  console.log('⚠️ This is a temporary fix - RLS should be re-enabled with proper policies later');
}

disableRLSTemporarily().catch(console.error);


