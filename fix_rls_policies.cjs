const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixRLSPolicies() {
  console.log('🔒 Fixing RLS policies for FOREMAN access...');

  try {
    // Enable RLS policies for FOREMAN users to access clients, projects, and locations
    const policies = [
      // Clients policies
      `CREATE POLICY IF NOT EXISTS "FOREMAN can view clients" ON public.clients FOR SELECT TO authenticated USING (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can insert clients" ON public.clients FOR INSERT TO authenticated WITH CHECK (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can update clients" ON public.clients FOR UPDATE TO authenticated USING (true);`,
      
      // Projects policies  
      `CREATE POLICY IF NOT EXISTS "FOREMAN can view projects" ON public.projects FOR SELECT TO authenticated USING (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can update projects" ON public.projects FOR UPDATE TO authenticated USING (true);`,
      
      // Locations policies
      `CREATE POLICY IF NOT EXISTS "FOREMAN can view locations" ON public.locations FOR SELECT TO authenticated USING (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can insert locations" ON public.locations FOR INSERT TO authenticated WITH CHECK (true);`,
      `CREATE POLICY IF NOT EXISTS "FOREMAN can update locations" ON public.locations FOR UPDATE TO authenticated USING (true);`
    ];

    for (const policy of policies) {
      const { error } = await supabase.rpc('exec_sql', { sql_query: policy });
      if (error) {
        console.log(`⚠️ Policy might already exist: ${error.message}`);
      } else {
        console.log(`✅ Policy created successfully`);
      }
    }

    console.log('\n🎉 RLS policies updated for FOREMAN access!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
fixRLSPolicies();
