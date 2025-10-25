const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMzIsImV4cCI6MjA3NjUyMjEzMzJ9.9ymo0NYDSxBO0Sm25DBjrvIYX_u5Xxg9ee0P-HyBOQk';

async function checkNewUser() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('Checking new user in database...');
  
  // Check auth users
  const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
  if (authError) {
    console.error('Error fetching auth users:', authError);
    return;
  }
  
  const newUser = authUsers.users.find(u => u.email === 'test-client@example.com');
  if (newUser) {
    console.log('Auth user found:', {
      id: newUser.id,
      email: newUser.email,
      created_at: newUser.created_at
    });
    
    // Check client portal users
    const { data: portalUsers, error: portalError } = await supabase
      .from('client_portal_users')
      .select('*')
      .eq('id', newUser.id);
    
    if (portalError) {
      console.error('Error fetching portal users:', portalError);
    } else {
      console.log('Portal users:', portalUsers);
    }
    
    // Check user roles
    const { data: roles, error: roleError } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', newUser.id);
    
    if (roleError) {
      console.error('Error fetching roles:', roleError);
    } else {
      console.log('User roles:', roles);
    }
    
  } else {
    console.log('New user not found in auth users');
  }
}

checkNewUser();


