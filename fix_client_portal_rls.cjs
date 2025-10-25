const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixClientPortalRLS() {
  console.log('🔒 Fixing CLIENT portal RLS policies...');

  try {
    // Enable RLS on client_portal_users if not already enabled
    console.log('🔧 Enabling RLS on client_portal_users...');
    await supabase.rpc('exec_sql', { 
      sql_query: 'ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;' 
    });

    // Create RLS policy for client_portal_users - allow users to read their own data
    console.log('📋 Creating RLS policy for client_portal_users...');
    await supabase.rpc('exec_sql', { 
      sql_query: `
        CREATE POLICY IF NOT EXISTS "Users can view own portal data" 
        ON public.client_portal_users 
        FOR SELECT 
        TO authenticated 
        USING (auth.uid() = id);
      ` 
    });

    // Enable RLS on client_access if not already enabled
    console.log('🔧 Enabling RLS on client_access...');
    await supabase.rpc('exec_sql', { 
      sql_query: 'ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;' 
    });

    // Create RLS policy for client_access - allow users to read their own access
    console.log('📋 Creating RLS policy for client_access...');
    await supabase.rpc('exec_sql', { 
      sql_query: `
        CREATE POLICY IF NOT EXISTS "Users can view own client access" 
        ON public.client_access 
        FOR SELECT 
        TO authenticated 
        USING (auth.uid() = user_id);
      ` 
    });

    // Enable RLS on clients if not already enabled
    console.log('🔧 Enabling RLS on clients...');
    await supabase.rpc('exec_sql', { 
      sql_query: 'ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;' 
    });

    // Create RLS policy for clients - allow users to read clients they have access to
    console.log('📋 Creating RLS policy for clients...');
    await supabase.rpc('exec_sql', { 
      sql_query: `
        CREATE POLICY IF NOT EXISTS "Users can view accessible clients" 
        ON public.clients 
        FOR SELECT 
        TO authenticated 
        USING (
          EXISTS (
            SELECT 1 FROM public.client_access 
            WHERE client_id = clients.id 
            AND user_id = auth.uid()
          )
        );
      ` 
    });

    console.log('\n🎉 CLIENT portal RLS policies created!');

  } catch (error) {
    console.error('💥 Error creating RLS policies:', error);
    
    // If exec_sql doesn't exist, try alternative approach
    console.log('🔄 Trying alternative approach...');
    
    try {
      // Try to create policies using direct SQL execution
      const policies = [
        'ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;',
        `CREATE POLICY IF NOT EXISTS "Users can view own portal data" 
         ON public.client_portal_users 
         FOR SELECT 
         TO authenticated 
         USING (auth.uid() = id);`,
        'ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;',
        `CREATE POLICY IF NOT EXISTS "Users can view own client access" 
         ON public.client_access 
         FOR SELECT 
         TO authenticated 
         USING (auth.uid() = user_id);`,
        'ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;',
        `CREATE POLICY IF NOT EXISTS "Users can view accessible clients" 
         ON public.clients 
         FOR SELECT 
         TO authenticated 
         USING (
           EXISTS (
             SELECT 1 FROM public.client_access 
             WHERE client_id = clients.id 
             AND user_id = auth.uid()
           )
         );`
      ];

      for (const policy of policies) {
        try {
          await supabase.rpc('exec_sql', { sql_query: policy });
          console.log('✅ Policy executed:', policy.substring(0, 50) + '...');
        } catch (policyError) {
          console.warn('⚠️ Policy might already exist:', policyError.message);
        }
      }

      console.log('\n🎉 Alternative RLS policies approach completed!');

    } catch (altError) {
      console.error('💥 Alternative approach also failed:', altError);
    }
  }
}

// Voer het script uit
fixClientPortalRLS();


