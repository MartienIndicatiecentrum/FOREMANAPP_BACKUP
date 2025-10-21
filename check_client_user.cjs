const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkClientUser() {
  console.log('🔍 Checking CLIENT user setup...\n');

  try {
    // Get user ID
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    if (usersError) {
      console.error('❌ Error listing users:', usersError);
      return;
    }

    const clientUser = users.users.find(user => user.email === 'client@amsterdam.nl');
    if (!clientUser) {
      console.error('❌ Client user not found');
      return;
    }

    console.log('✅ Found client user:', clientUser.email, 'ID:', clientUser.id);

    // Check user roles
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', clientUser.id);

    if (rolesError) {
      console.error('❌ Error fetching roles:', rolesError);
    } else {
      console.log('✅ User roles:', roles);
    }

    // Check client portal users
    const { data: portalUser, error: portalError } = await supabase
      .from('client_portal_users')
      .select('*')
      .eq('id', clientUser.id);

    if (portalError) {
      console.error('❌ Error fetching portal user:', portalError);
    } else {
      console.log('✅ Portal user:', portalUser);
    }

    // Check client access
    const { data: clientAccess, error: accessError } = await supabase
      .from('client_access')
      .select('*')
      .eq('user_id', clientUser.id);

    if (accessError) {
      console.error('❌ Error fetching client access:', accessError);
    } else {
      console.log('✅ Client access:', clientAccess);
    }

    // Check profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', clientUser.id);

    if (profileError) {
      console.error('❌ Error fetching profile:', profileError);
    } else {
      console.log('✅ Profile:', profile);
    }

    console.log('\n🎉 CLIENT user check completed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
checkClientUser();
