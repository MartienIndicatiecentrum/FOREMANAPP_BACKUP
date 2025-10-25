const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function createSimpleRLSPolicies() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🔧 Creating simple RLS policies...');
  
  // Create a simple policy that doesn't cause recursion
  const policies = [
    // Simple policy for client_portal_users - just check if user exists
    `DROP POLICY IF EXISTS "CLIENT users can read own portal data" ON public.client_portal_users;`,
    `CREATE POLICY "CLIENT users can read own portal data" ON public.client_portal_users FOR SELECT TO authenticated USING (id = auth.uid());`,
    
    // Simple policy for client_access - just check user_id
    `DROP POLICY IF EXISTS "CLIENT users can read own access" ON public.client_access;`,
    `CREATE POLICY "CLIENT users can read own access" ON public.client_access FOR SELECT TO authenticated USING (user_id = auth.uid());`,
    
    // Simple policy for clients - check if user has access
    `DROP POLICY IF EXISTS "CLIENT users can read assigned clients" ON public.clients;`,
    `CREATE POLICY "CLIENT users can read assigned clients" ON public.clients FOR SELECT TO authenticated USING (id IN (SELECT client_id FROM public.client_access WHERE user_id = auth.uid()));`,
  ];

  for (let i = 0; i < policies.length; i++) {
    const policy = policies[i];
    console.log(`\n🔄 Executing policy ${i + 1}:`);
    console.log(policy.substring(0, 100) + '...');
    
    try {
      // Try to execute via a custom function
      const { error } = await supabase.rpc('exec_sql', { sql_query: policy });
      if (error) {
        console.warn(`⚠️ Policy ${i + 1} failed: ${error.message}`);
      } else {
        console.log(`✅ Policy ${i + 1} executed successfully`);
      }
    } catch (err) {
      console.warn(`⚠️ Policy ${i + 1} error: ${err.message}`);
    }
  }
  
  console.log('\n🎉 Simple RLS policies created!');
}

createSimpleRLSPolicies().catch(console.error);


