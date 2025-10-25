const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixClientPortalUser() {
  console.log('🔧 Fixing CLIENT portal user schema...');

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

    // Update the client_portal_users record to include auth_user_id
    const { data: updateData, error: updateError } = await supabase
      .from('client_portal_users')
      .update({ 
        auth_user_id: clientUser.id,
        is_active: true,
        email_verified: true
      })
      .eq('id', clientUser.id);

    if (updateError) {
      console.error('❌ Error updating portal user:', updateError);
    } else {
      console.log('✅ Portal user updated with auth_user_id');
    }

    // Also update client_access to use the correct user_id
    const { data: accessData, error: accessError } = await supabase
      .from('client_access')
      .update({ 
        client_portal_user_id: clientUser.id
      })
      .eq('user_id', clientUser.id);

    if (accessError) {
      console.error('❌ Error updating client access:', accessError);
    } else {
      console.log('✅ Client access updated with portal_user_id');
    }

    // Verify the setup
    const { data: portalUser, error: portalError } = await supabase
      .from('client_portal_users')
      .select('*')
      .eq('id', clientUser.id)
      .single();

    if (portalError) {
      console.error('❌ Error verifying portal user:', portalError);
    } else {
      console.log('✅ Portal user verified:', {
        id: portalUser.id,
        email: portalUser.email,
        auth_user_id: portalUser.auth_user_id,
        is_active: portalUser.is_active
      });
    }

    const { data: access, error: accessVerifyError } = await supabase
      .from('client_access')
      .select('*')
      .eq('user_id', clientUser.id);

    if (accessVerifyError) {
      console.error('❌ Error verifying client access:', accessVerifyError);
    } else {
      console.log('✅ Client access verified:', access);
    }

    console.log('\n🎉 CLIENT portal user schema fixed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
fixClientPortalUser();


