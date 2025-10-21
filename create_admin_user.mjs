/**
 * Create admin user using Supabase Admin API
 * This ensures proper password hashing and authentication
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load .env and .env.local files
dotenv.config();
dotenv.config({ path: '.env.local' });

// Use Service Role Key (admin privileges)
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  console.log('🔧 Creating admin user via Supabase Auth API...\n');

  const email = 'admin.test@voormanapp.nl';
  const password = 'AdminTest123!';
  const fullName = 'Admin Test';

  try {
    // Step 1: Create user via Auth Admin API
    console.log(`📧 Creating user: ${email}`);

    const { data: userData, error: signUpError } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: fullName
      }
    });

    if (signUpError) {
      if (signUpError.message?.includes('already registered')) {
        console.log('⚠️  User already exists. Trying to update password...');

        // Get existing user
        const { data: users } = await supabase.auth.admin.listUsers();
        const existingUser = users.users.find(u => u.email === email);

        if (existingUser) {
          // Update password
          const { error: updateError } = await supabase.auth.admin.updateUserById(
            existingUser.id,
            { password: password }
          );

          if (updateError) {
            throw updateError;
          }

          console.log('✅ Password updated for existing user');
          console.log(`   User ID: ${existingUser.id}`);

          // Continue with the existing user
          await setupUserRoles(existingUser.id, email, fullName);
          return;
        }
      }
      throw signUpError;
    }

    console.log('✅ User created successfully!');
    console.log(`   User ID: ${userData.user.id}`);
    console.log(`   Email: ${userData.user.email}`);

    // Step 2: Setup user roles and profile
    await setupUserRoles(userData.user.id, email, fullName);

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
}

async function setupUserRoles(userId, email, fullName) {
  console.log('\n📋 Setting up user profile and roles...');

  try {
    // Create/update profile
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email: email,
        full_name: fullName
      }, {
        onConflict: 'id'
      });

    if (profileError) {
      console.error('⚠️  Profile error:', profileError.message);
    } else {
      console.log('✅ Profile created');
    }

    // Add roles: ADMIN, OFFICE, FOREMAN
    const roles = ['ADMIN', 'OFFICE', 'FOREMAN'];

    for (const role of roles) {
      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert({
          user_id: userId,
          role: role
        }, {
          onConflict: 'user_id,role'
        });

      if (roleError) {
        console.error(`⚠️  Role ${role} error:`, roleError.message);
      } else {
        console.log(`✅ Role added: ${role}`);
      }
    }

    console.log('\n✅ Admin user setup complete!');
    console.log('\n📝 Login credentials:');
    console.log(`   Email: ${email}`);
    console.log(`   Password: AdminTest123!`);
    console.log('\n🚀 You can now log in to the application');

  } catch (error) {
    console.error('❌ Error setting up user roles:', error.message);
    throw error;
  }
}

// Run the script
createAdminUser();
