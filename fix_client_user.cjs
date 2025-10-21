const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixClientUser() {
  console.log('🔧 Fixing CLIENT user setup...');

  try {
    // First, get the user ID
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

    console.log('✅ Found client user:', clientUser.email);

    // Add to client_portal_users table
    const { data: portalUserData, error: portalUserError } = await supabase
      .from('client_portal_users')
      .upsert({
        id: clientUser.id,
        email: clientUser.email,
        full_name: 'Gemeente Amsterdam Client',
        is_active: true
      }, { onConflict: 'id' });

    if (portalUserError) {
      console.error('❌ Error creating portal user:', portalUserError);
    } else {
      console.log('✅ Portal user created');
    }

    // Now create client access
    const { data: clientAccessData, error: clientAccessError } = await supabase
      .from('client_access')
      .upsert({
        user_id: clientUser.id,
        client_id: '11111111-1111-1111-1111-111111111111' // Gemeente Amsterdam
      }, { onConflict: 'user_id,client_id' });

    if (clientAccessError) {
      console.error('❌ Error creating client access:', clientAccessError);
    } else {
      console.log('✅ Client access granted to Gemeente Amsterdam');
    }

    console.log('\n🎉 CLIENT user setup completed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
fixClientUser();
