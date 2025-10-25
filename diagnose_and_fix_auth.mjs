import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Test user credentials
const TEST_EMAIL = 'admin@voormanapp.demo';
const TEST_PASSWORD = 'Demo123456';
const TEST_NAME = 'Admin User';

console.log('🔍 VOORMANAPP AUTHENTICATION DIAGNOSTICS\n');
console.log('═══════════════════════════════════════════════\n');

// PHASE 1: DIAGNOSTICS
console.log('📊 PHASE 1: DIAGNOSTIC CHECKS\n');

// 1. Check existing auth users
console.log('1️⃣ Checking auth.users table...');
try {
  const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

  if (authError) {
    console.error('❌ Error accessing auth.users:', authError.message);
  } else {
    console.log(`✅ Found ${authUsers.users.length} auth users:`);
    authUsers.users.forEach(user => {
      console.log(`   - ${user.email} (ID: ${user.id})`);
      console.log(`     Created: ${new Date(user.created_at).toLocaleString()}`);
      console.log(`     Email confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`);
    });
  }
} catch (err) {
  console.error('❌ Error:', err.message);
}

console.log('\n2️⃣ Checking user_roles table...');
try {
  const { data: roles, error: rolesError } = await supabase
    .from('user_roles')
    .select('user_id, role');

  if (rolesError) {
    console.error('❌ Error accessing user_roles:', rolesError.message);
  } else {
    console.log(`✅ Found ${roles.length} role assignments:`);

    // Group by user
    const rolesByUser = {};
    roles.forEach(r => {
      if (!rolesByUser[r.user_id]) rolesByUser[r.user_id] = [];
      rolesByUser[r.user_id].push(r.role);
    });

    Object.entries(rolesByUser).forEach(([userId, userRoles]) => {
      console.log(`   - User ${userId.substring(0, 8)}...: ${userRoles.join(', ')}`);
    });
  }
} catch (err) {
  console.error('❌ Error:', err.message);
}

console.log('\n3️⃣ Checking client_access table...');
try {
  const { data: access, error: accessError } = await supabase
    .from('client_access')
    .select('user_id, client_id, access_level, client:clients(name)');

  if (accessError) {
    console.error('❌ Error accessing client_access:', accessError.message);
  } else {
    console.log(`✅ Found ${access.length} client access records:`);
    access.forEach(a => {
      console.log(`   - User ${a.user_id.substring(0, 8)}... → ${a.client?.name || 'Unknown'} (${a.access_level})`);
    });
  }
} catch (err) {
  console.error('❌ Error:', err.message);
}

console.log('\n4️⃣ Checking client_portal_users table...');
try {
  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('id, email, full_name, is_active');

  if (portalError) {
    console.error('❌ Error accessing client_portal_users:', portalError.message);
  } else {
    console.log(`✅ Found ${portalUsers.length} client portal users:`);
    portalUsers.forEach(u => {
      console.log(`   - ${u.email} (${u.full_name}) - Active: ${u.is_active}`);
    });
  }
} catch (err) {
  console.error('❌ Error:', err.message);
}

// PHASE 2: CHECK IF TEST USER EXISTS
console.log('\n\n═══════════════════════════════════════════════\n');
console.log('📊 PHASE 2: TEST USER VERIFICATION\n');

let testUser = null;

try {
  const { data: authUsers } = await supabase.auth.admin.listUsers();
  testUser = authUsers.users.find(u => u.email === TEST_EMAIL);

  if (testUser) {
    console.log(`✅ Test user exists: ${TEST_EMAIL}`);
    console.log(`   User ID: ${testUser.id}`);
    console.log(`   Email confirmed: ${testUser.email_confirmed_at ? 'Yes' : 'No'}`);

    // Check roles
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', testUser.id);

    const roles = userRoles?.map(r => r.role) || [];
    console.log(`   Roles: ${roles.length > 0 ? roles.join(', ') : 'NONE'}`);

    const requiredRoles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];
    const missingRoles = requiredRoles.filter(r => !roles.includes(r));

    if (missingRoles.length > 0) {
      console.log(`   ⚠️  Missing roles: ${missingRoles.join(', ')}`);
    } else {
      console.log(`   ✅ All required roles present`);
    }

    // Check client access
    const { data: clientAccess } = await supabase
      .from('client_access')
      .select('client_id, access_level, client:clients(name)')
      .eq('user_id', testUser.id);

    console.log(`   Client access: ${clientAccess?.length || 0} clients`);

  } else {
    console.log(`❌ Test user NOT FOUND: ${TEST_EMAIL}`);
    console.log(`   This user needs to be created!`);
  }
} catch (err) {
  console.error('❌ Error checking test user:', err.message);
}

// PHASE 3: CREATE/FIX TEST USER
console.log('\n\n═══════════════════════════════════════════════\n');
console.log('🔧 PHASE 3: CREATE/FIX TEST USER\n');

if (!testUser) {
  console.log('Creating new test user...\n');

  try {
    // 1. Create auth user
    console.log('1️⃣ Creating auth user...');
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: TEST_NAME
      }
    });

    if (createError) {
      console.error('❌ Error creating auth user:', createError.message);
      process.exit(1);
    }

    console.log(`✅ Auth user created: ${newUser.user.id}`);
    testUser = newUser.user;

    // 2. Create profile
    console.log('\n2️⃣ Creating profile...');
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: testUser.id,
        email: TEST_EMAIL,
        full_name: TEST_NAME
      });

    if (profileError) {
      console.error('⚠️  Profile error:', profileError.message);
    } else {
      console.log('✅ Profile created');
    }

    // 3. Add roles
    console.log('\n3️⃣ Adding user roles...');
    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];

    for (const role of roles) {
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: testUser.id,
          role: role
        });

      if (roleError) {
        console.error(`⚠️  Role ${role}:`, roleError.message);
      } else {
        console.log(`✅ Added role: ${role}`);
      }
    }

    // 4. Create staff record
    console.log('\n4️⃣ Creating staff record...');
    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .insert({
        user_id: testUser.id,
        name: TEST_NAME,
        email: TEST_EMAIL,
        hourly_rate: 50.00,
        zzp: false
      })
      .select()
      .single();

    if (staffError) {
      console.error('⚠️  Staff error:', staffError.message);
    } else {
      console.log(`✅ Staff record created: ${staff.id}`);
    }

    // 5. Create client portal user
    console.log('\n5️⃣ Creating client_portal_users record...');
    const { error: portalError } = await supabase
      .from('client_portal_users')
      .insert({
        id: testUser.id,
        email: TEST_EMAIL,
        full_name: TEST_NAME,
        company_name: 'Test Klant BV',
        is_active: true
      });

    if (portalError) {
      console.error('⚠️  Client portal user error:', portalError.message);
    } else {
      console.log('✅ Client portal user created');
    }

    // 6. Grant access to all clients
    console.log('\n6️⃣ Granting access to all clients...');
    const { data: clients } = await supabase
      .from('clients')
      .select('id, name');

    console.log(`Found ${clients?.length || 0} clients`);

    for (const client of clients || []) {
      const { error: accessError } = await supabase
        .from('client_access')
        .insert({
          client_id: client.id,
          user_id: testUser.id,
          access_level: 'ADMIN'
        });

      if (accessError) {
        console.error(`⚠️  Access to ${client.name}:`, accessError.message);
      } else {
        console.log(`✅ Access granted: ${client.name}`);
      }
    }

  } catch (err) {
    console.error('❌ Error in user creation:', err.message);
    process.exit(1);
  }

} else {
  console.log('Test user already exists. Checking for missing components...\n');

  // Fix missing roles
  const { data: existingRoles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', testUser.id);

  const currentRoles = existingRoles?.map(r => r.role) || [];
  const requiredRoles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];
  const missingRoles = requiredRoles.filter(r => !currentRoles.includes(r));

  if (missingRoles.length > 0) {
    console.log(`Adding missing roles: ${missingRoles.join(', ')}`);

    for (const role of missingRoles) {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: testUser.id, role });

      if (error) {
        console.error(`⚠️  Error adding ${role}:`, error.message);
      } else {
        console.log(`✅ Added role: ${role}`);
      }
    }
  }

  // Check client access
  const { data: access, error: accessCheckError } = await supabase
    .from('client_access')
    .select('client_id')
    .eq('user_id', testUser.id);

  if (!accessCheckError && access.length === 0) {
    console.log('\nNo client access found. Granting access to all clients...');

    const { data: clients } = await supabase
      .from('clients')
      .select('id, name');

    for (const client of clients || []) {
      const { error } = await supabase
        .from('client_access')
        .insert({
          client_id: client.id,
          user_id: testUser.id,
          access_level: 'ADMIN'
        });

      if (error) {
        console.error(`⚠️  Error granting access to ${client.name}:`, error.message);
      } else {
        console.log(`✅ Access granted: ${client.name}`);
      }
    }
  }

  // Check client_portal_users
  const { data: portalUser } = await supabase
    .from('client_portal_users')
    .select('id')
    .eq('id', testUser.id)
    .single();

  if (!portalUser) {
    console.log('\nCreating missing client_portal_users record...');

    const { error } = await supabase
      .from('client_portal_users')
      .insert({
        id: testUser.id,
        email: TEST_EMAIL,
        full_name: TEST_NAME,
        company_name: 'Test Klant BV',
        is_active: true
      });

    if (error) {
      console.error('⚠️  Error:', error.message);
    } else {
      console.log('✅ Client portal user created');
    }
  }
}

// PHASE 4: VERIFICATION
console.log('\n\n═══════════════════════════════════════════════\n');
console.log('✅ PHASE 4: FINAL VERIFICATION\n');

if (testUser) {
  // Verify everything is set up correctly
  const { data: finalRoles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', testUser.id);

  const { data: finalAccess } = await supabase
    .from('client_access')
    .select('client_id, client:clients(name)')
    .eq('user_id', testUser.id);

  const { data: finalPortalUser } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('id', testUser.id)
    .single();

  console.log('📋 TEST USER SETUP COMPLETE\n');
  console.log('═══════════════════════════════════════════════');
  console.log(`📧 Email:       ${TEST_EMAIL}`);
  console.log(`🔑 Password:    ${TEST_PASSWORD}`);
  console.log(`👤 Name:        ${TEST_NAME}`);
  console.log(`🆔 User ID:     ${testUser.id}`);
  console.log(`🎭 Roles:       ${finalRoles?.map(r => r.role).join(', ') || 'NONE'}`);
  console.log(`🏢 Clients:     ${finalAccess?.length || 0} clients accessible`);
  console.log(`✅ Portal User: ${finalPortalUser ? 'Created' : 'Missing'}`);
  console.log('═══════════════════════════════════════════════');
  console.log('\n🌐 LOGIN URL:');
  console.log('   http://localhost:8080/portal/login');
  console.log('\n✅ You can now login with the credentials above!\n');

  if (finalAccess && finalAccess.length > 0) {
    console.log('📊 Accessible Clients:');
    finalAccess.forEach(a => {
      console.log(`   - ${a.client?.name || 'Unknown'}`);
    });
  }
}

console.log('\n🏁 Diagnostic and fix script completed!\n');
