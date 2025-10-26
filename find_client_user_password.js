import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function findClientUserPassword() {
  console.log('🔍 Finding CLIENT user credentials...\n');
  
  try {
    // Get all CLIENT users
    const { data: clientRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'CLIENT');
    
    if (!clientRoles || clientRoles.length === 0) {
      console.log('❌ No CLIENT users found');
      return;
    }
    
    console.log(`Found ${clientRoles.length} CLIENT users:\n`);
    
    for (const role of clientRoles) {
      const { data: user, error: userError } = await supabase.auth.admin.getUserById(role.user_id);
      
      if (userError) {
        console.error(`❌ Error getting user ${role.user_id}:`, userError.message);
        continue;
      }
      
      const email = user.user?.email;
      console.log(`User: ${email}`);
      console.log(`ID: ${user.user?.id}`);
      console.log(`Email confirmed: ${user.user?.email_confirmed_at ? 'Yes' : 'No'}`);
      
      // Try common passwords
      const passwords = [
        'TestPassword123!',
        'testpassword',
        'password123',
        'admin123',
        '123456',
        'voormanapp',
        'test123',
        'Password123!'
      ];
      
      console.log('\nTrying passwords...');
      let found = false;
      
      for (const password of passwords) {
        const testAuth = createClient(SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.YEH6kPqRbTN2JN6N0wDcJtx_OqzHRokYK7wlDZkzMwE');
        
        const { error } = await testAuth.auth.signInWithPassword({
          email,
          password
        });
        
        if (!error) {
          console.log(`✅ CORRECT PASSWORD: ${password}`);
          console.log(`\n📋 Use these credentials:`);
          console.log(`   Email: ${email}`);
          console.log(`   Password: ${password}\n`);
          found = true;
          break;
        }
      }
      
      if (!found) {
        console.log('❌ Could not find password, reset needed');
      }
      
      console.log('---\n');
    }
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

findClientUserPassword();

