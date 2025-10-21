const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function createOfficeUser() {
  console.log('🏢 Creating OFFICE test user...');

  try {
    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'office@voormanapp.nl',
      password: 'OfficePassword123!',
      email_confirm: true, // Skip email confirmation
      user_metadata: {
        full_name: 'Office Manager'
      }
    });

    if (authError) {
      console.error('❌ Error creating auth user:', authError);
      return;
    }

    console.log('✅ Auth user created:', authData.user.email);

    // Create profile in profiles table
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: authData.user.email,
        full_name: 'Office Manager'
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('❌ Error creating profile:', profileError);
    } else {
      console.log('✅ Profile created');
    }

    // Create user role
    const { data: roleData, error: roleError } = await supabase
      .from('user_roles')
      .upsert({
        user_id: authData.user.id,
        role: 'OFFICE'
      }, { onConflict: 'user_id,role' });

    if (roleError) {
      console.error('❌ Error creating user role:', roleError);
    } else {
      console.log('✅ User role created: OFFICE');
    }

    console.log('\n🎉 OFFICE test user created successfully!');
    console.log('📧 Email: office@voormanapp.nl');
    console.log('🔑 Password: OfficePassword123!');
    console.log('👤 Role: OFFICE');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
createOfficeUser();
