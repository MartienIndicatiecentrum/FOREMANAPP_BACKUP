const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function checkNewUser() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('Checking new user in database...');
  
  // Check client portal users
  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('email', 'test-client@example.com');
  
  if (portalError) {
    console.error('Error fetching portal users:', portalError);
  } else {
    console.log('Portal users found:', portalUsers);
    
    if (portalUsers && portalUsers.length > 0) {
      const user = portalUsers[0];
      console.log('User details:', {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        is_active: user.is_active
      });
      
      // Check user roles
      const { data: roles, error: roleError } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', user.id);
      
      if (roleError) {
        console.error('Error fetching roles:', roleError);
      } else {
        console.log('User roles:', roles);
      }
    }
  }
}

checkNewUser();
