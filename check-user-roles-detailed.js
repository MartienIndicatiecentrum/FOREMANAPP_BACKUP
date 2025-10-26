import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

console.log('🔍 Checking user roles in detail...\n');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkUserRoles() {
  try {
    // Get all auth users
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error('❌ Error fetching auth users:', authError.message);
      return;
    }

    console.log(`Found ${authUsers.users.length} users in auth.users\n`);

    // Check user_roles for each user
    const { data: userRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*');

    if (rolesError) {
      console.error('❌ Error fetching user roles:', rolesError.message);
      return;
    }

    console.log(`Found ${userRoles.length} role assignments in user_roles\n`);
    console.log('=' .repeat(80));

    // Create a map of user_id to roles
    const rolesMap = {};
    userRoles.forEach(ur => {
      if (!rolesMap[ur.user_id]) {
        rolesMap[ur.user_id] = [];
      }
      rolesMap[ur.user_id].push(ur.role);
    });

    // Check each user
    console.log('\n📋 USER ROLE REPORT:\n');

    let usersWithRoles = 0;
    let usersWithoutRoles = 0;

    authUsers.users.forEach((user, index) => {
      const roles = rolesMap[user.id] || [];
      const hasRoles = roles.length > 0;

      if (hasRoles) {
        usersWithRoles++;
      } else {
        usersWithoutRoles++;
      }

      console.log(`${index + 1}. ${hasRoles ? '✅' : '❌'} ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Roles: ${roles.length > 0 ? roles.join(', ') : '⚠️  NO ROLES ASSIGNED'}`);
      console.log(`   Created: ${new Date(user.created_at).toLocaleString()}`);
      console.log('');
    });

    console.log('=' .repeat(80));
    console.log(`\n📊 SUMMARY:`);
    console.log(`   Users with roles: ${usersWithRoles}`);
    console.log(`   Users WITHOUT roles: ${usersWithoutRoles} ⚠️`);
    console.log(`   Total users: ${authUsers.users.length}`);

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

checkUserRoles();
