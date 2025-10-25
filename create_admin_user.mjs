// Create admin user for login
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM3raZtqoIvoXld3b3C6p7yWUV1xs3v3C5K2L1Y2E';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createAdminUser() {
  console.log('👤 Creating admin user for login...\n');

  try {
    // Check if admin user already exists
    const { data: existingUser } = await supabase.auth.admin.getUserByEmail('admin@voormanapp.nl');
    
    if (existingUser.user) {
      console.log('✅ Admin user already exists');
      console.log(`📧 Email: ${existingUser.user.email}`);
      console.log(`🆔 ID: ${existingUser.user.id}`);
      return;
    }

    // Create admin user
    const { data, error } = await supabase.auth.admin.createUser({
      email: 'admin@voormanapp.nl',
      password: 'admin123',
      email_confirm: true,
      user_metadata: {
        name: 'Admin User',
        role: 'ADMIN'
      }
    });

    if (error) {
      console.error('❌ Error creating admin user:', error.message);
      return;
    }

    console.log('✅ Admin user created successfully!');
    console.log(`📧 Email: ${data.user.email}`);
    console.log(`🆔 ID: ${data.user.id}`);
    console.log(`🔑 Password: admin123`);

    // Create profile for admin user
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        email: data.user.email,
        name: 'Admin User',
        role: 'ADMIN',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    if (profileError) {
      console.log('⚠️ Profile creation failed (table might not exist):', profileError.message);
    } else {
      console.log('✅ Admin profile created');
    }

    // Create user role
    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({
        user_id: data.user.id,
        role: 'ADMIN',
        created_at: new Date().toISOString()
      });

    if (roleError) {
      console.log('⚠️ User role creation failed (table might not exist):', roleError.message);
    } else {
      console.log('✅ Admin role assigned');
    }

    console.log('\n🎉 Admin user setup complete!');
    console.log('📝 Login credentials:');
    console.log('   Email: admin@voormanapp.nl');
    console.log('   Password: admin123');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

createAdminUser().catch(console.error);