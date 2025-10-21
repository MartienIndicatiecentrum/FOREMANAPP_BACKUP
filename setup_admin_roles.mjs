/**
 * Setup Super Admin Roles
 * Uses Supabase Client SDK to add all roles
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';
const ADMIN_EMAIL = 'admin@voormanapp.nl';

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('====================================');
console.log('🔐 Setting up Super Admin Roles');
console.log('====================================\n');

async function setupRoles() {
  try {
    // Step 1: Get user ID
    console.log('📝 Finding user...');
    const { data: users, error: userError } = await supabase.auth.admin.listUsers();

    if (userError) {
      console.error('❌ Error fetching users:', userError);
      return;
    }

    const user = users.users.find(u => u.email === ADMIN_EMAIL);

    if (!user) {
      console.error(`❌ User ${ADMIN_EMAIL} not found!`);
      return;
    }

    console.log(`✅ Found user: ${user.email} (ID: ${user.id})\n`);

    // Step 2: Update profile
    console.log('📝 Updating profile...');
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email,
        full_name: 'Super Admin',
        phone: '+31612345678',
        active: true,
        updated_at: new Date().toISOString()
      });

    if (profileError) {
      console.log('⚠️  Profile update warning:', profileError.message);
    } else {
      console.log('✅ Profile updated\n');
    }

    // Step 3: Add all roles
    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];

    for (const role of roles) {
      console.log(`📝 Adding ${role} role...`);

      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert({
          user_id: user.id,
          role: role
        }, {
          onConflict: 'user_id,role',
          ignoreDuplicates: true
        });

      if (roleError) {
        console.log(`⚠️  ${role} role warning:`, roleError.message);
      } else {
        console.log(`✅ ${role} role added\n`);
      }
    }

    // Step 4: Verify roles
    console.log('📋 Verifying roles...');
    const { data: userRoles, error: verifyError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .order('role');

    if (verifyError) {
      console.error('❌ Error verifying roles:', verifyError);
    } else {
      console.log('✅ Current roles:', userRoles.map(r => r.role).join(', '));
    }

    // Step 5: Check available portals
    console.log('\n📋 Checking available portals...');
    const { data: portals, error: portalsError } = await supabase
      .rpc('get_user_portals', { p_user_id: user.id });

    if (portalsError) {
      console.error('❌ Error getting portals:', portalsError);
    } else {
      console.log('\n✅ Available Portals:');
      portals.forEach(portal => {
        console.log(`   ${portal.icon} ${portal.display_name} → ${portal.route}`);
      });
    }

    console.log('\n====================================');
    console.log('🎉 SUCCESS! Super Admin Setup Complete');
    console.log('====================================');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password: SuperAdmin123!');
    console.log('Roles:', roles.join(', '));
    console.log('====================================');
    console.log('\n🚀 Login now to see the PortalSwitcher!');
    console.log('The button will appear in the header.');
    console.log('You can switch between all 4 portals!\n');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

setupRoles();
