const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugClientPortalUser() {
  console.log('🔍 Debugging CLIENT portal user...');

  try {
    // Get the client user ID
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

    // Check what's in client_portal_users table
    const { data: portalUsers, error: portalError } = await supabase
      .from('client_portal_users')
      .select('*');

    if (portalError) {
      console.error('❌ Error fetching portal users:', portalError);
    } else {
      console.log('📋 All portal users:', portalUsers);
    }

    // Check if our user exists in client_portal_users
    const { data: ourPortalUser, error: ourError } = await supabase
      .from('client_portal_users')
      .select('*')
      .eq('id', clientUser.id);

    if (ourError) {
      console.error('❌ Error fetching our portal user:', ourError);
    } else {
      console.log('👤 Our portal user:', ourPortalUser);
    }

    // Check client_access table
    const { data: access, error: accessError } = await supabase
      .from('client_access')
      .select('*');

    if (accessError) {
      console.error('❌ Error fetching client access:', accessError);
    } else {
      console.log('🔐 All client access:', access);
    }

    // Check if we need to create the portal user record
    if (!ourPortalUser || ourPortalUser.length === 0) {
      console.log('🔧 Creating missing portal user record...');
      
      const { data: createData, error: createError } = await supabase
        .from('client_portal_users')
        .insert({
          id: clientUser.id,
          email: clientUser.email,
          full_name: 'Gemeente Amsterdam Client',
          is_active: true,
          email_verified: true
        });

      if (createError) {
        console.error('❌ Error creating portal user:', createError);
      } else {
        console.log('✅ Portal user created successfully');
      }
    }

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
debugClientPortalUser();


