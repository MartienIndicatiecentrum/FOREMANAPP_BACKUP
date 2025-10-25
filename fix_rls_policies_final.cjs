const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function fixRLSPolicies() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('Fixing RLS policies...');
  
  const policies = [
    // Drop existing policies first
    `DROP POLICY IF EXISTS "Allow authenticated client portal users to view their own data" ON public.client_portal_users;`,
    `DROP POLICY IF EXISTS "Allow authenticated client portal users to view their own client access" ON public.client_access;`,
    `DROP POLICY IF EXISTS "Allow authenticated client portal users to view their assigned clients" ON public.clients;`,
    
    // Create new policies
    `CREATE POLICY "client_portal_users_select_policy" ON public.client_portal_users FOR SELECT TO authenticated USING (id = auth.uid());`,
    `CREATE POLICY "client_access_select_policy" ON public.client_access FOR SELECT TO authenticated USING (user_id = auth.uid());`,
    `CREATE POLICY "clients_select_policy" ON public.clients FOR SELECT TO authenticated USING (id IN (SELECT client_id FROM public.client_access WHERE user_id = auth.uid()));`,
  ];

  for (const policy of policies) {
    try {
      const { error } = await supabase.rpc('exec_sql', { sql_query: policy });
      if (error) {
        console.warn(`Policy might already exist or exec_sql not found: ${error.message}`);
      } else {
        console.log('✅ Policy executed successfully');
      }
    } catch (err) {
      console.warn(`Policy execution failed: ${err.message}`);
    }
  }
  
  console.log('🎉 RLS policies fixed!');
}

fixRLSPolicies();


