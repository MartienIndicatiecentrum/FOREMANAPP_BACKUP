import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  console.log('🔍 Checking for existing user...');

  // Check if user already exists
  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  const existingUser = existingUsers?.users?.find(u => u.email === 'admin@voormanapp.demo');

  let userId;

  if (existingUser) {
    console.log('✅ User already exists:', existingUser.id);
    userId = existingUser.id;
  } else {
    console.log('📝 Creating new user...');

    // Create user via Admin API
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email: 'admin@voormanapp.demo',
      password: 'admin123',
      email_confirm: true,
      user_metadata: {
        full_name: 'Admin User'
      }
    });

    if (createError) {
      console.error('❌ Error creating user:', createError);
      process.exit(1);
    }

    console.log('✅ User created:', newUser.user.id);
    userId = newUser.user.id;
  }

  // Create or update profile
  console.log('📝 Setting up profile...');
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      email: 'admin@voormanapp.demo',
      full_name: 'Admin User',
      updated_at: new Date().toISOString()
    });

  if (profileError) {
    console.error('⚠️ Profile error:', profileError);
  } else {
    console.log('✅ Profile created/updated');
  }

  // Add CLIENT role
  console.log('📝 Adding CLIENT role...');
  const { error: roleError } = await supabase
    .from('user_roles')
    .upsert({
      user_id: userId,
      role: 'CLIENT'
    }, {
      onConflict: 'user_id,role'
    });

  if (roleError) {
    console.error('⚠️ Role error:', roleError);
  } else {
    console.log('✅ CLIENT role added');
  }

  // Check for clients and add access
  console.log('📝 Setting up client access...');
  const { data: clients } = await supabase
    .from('clients')
    .select('id, name')
    .limit(1);

  if (clients && clients.length > 0) {
    const { error: accessError } = await supabase
      .from('client_access')
      .upsert({
        user_id: userId,
        client_id: clients[0].id,
        access_level: 'ADMIN'
      }, {
        onConflict: 'user_id,client_id'
      });

    if (accessError) {
      console.error('⚠️ Client access error:', accessError);
    } else {
      console.log(`✅ Client access added to: ${clients[0].name}`);
    }
  } else {
    console.log('⚠️ No clients found - you may need to create test data');
  }

  console.log('\n✅ Setup complete!');
  console.log('📧 Email: admin@voormanapp.demo');
  console.log('🔑 Password: admin123');
  console.log('🆔 User ID:', userId);
}

createAdminUser().catch(console.error);
