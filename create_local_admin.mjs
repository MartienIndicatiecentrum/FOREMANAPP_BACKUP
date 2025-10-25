import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://127.0.0.1:54321';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM3raZtqoIvoXld3b3C6p7yWUV1xs3v3C5K2L1Y2E';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🚀 Setting up multi-portal admin user for LOCAL database...\n');

const email = 'admin@voormanapp.demo';
const password = 'Demo123456';
const fullName = 'Admin User';
let userId;

// Step 1: Get or create auth user
console.log('Step 1: Checking for existing auth user...');
const { data: existingUsers } = await supabase.auth.admin.listUsers();
const existingUser = existingUsers?.users?.find(u => u.email === email);

if (existingUser) {
  userId = existingUser.id;
  console.log(`✅ Found existing auth user: ${userId}`);

  // Update password
  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
    password: password,
    email_confirm: true
  });

  if (updateError) {
    console.log(`⚠️  Could not update password: ${updateError.message}`);
  } else {
    console.log('✅ Password updated');
  }
} else {
  console.log('Creating new auth user...');
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: email,
    password: password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName
    }
  });

  if (authError) {
    console.error('❌ Failed to create auth user:', authError.message);
    process.exit(1);
  }

  userId = authData.user.id;
  console.log(`✅ Auth user created: ${userId}`);
}
console.log();

// Step 2: Create or update profile
console.log('Step 2: Setting up profile...');
const { data: existingProfile } = await supabase
  .from('profiles')
  .select('id')
  .eq('id', userId)
  .single();

if (existingProfile) {
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ full_name: fullName, email: email })
    .eq('id', userId);

  if (updateError) {
    console.error('❌ Failed to update profile:', updateError.message);
  } else {
    console.log('✅ Profile updated');
  }
} else {
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      email: email,
      full_name: fullName
    });

  if (profileError) {
    console.error('❌ Failed to create profile:', profileError.message);
  } else {
    console.log('✅ Profile created');
  }
}
console.log();

// Step 3: Add user roles (ADMIN, OFFICE, FOREMAN, CLIENT)
console.log('Step 3: Adding user roles...');
const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];

// First, get existing roles
const { data: existingRoles } = await supabase
  .from('user_roles')
  .select('role')
  .eq('user_id', userId);

const existingRoleNames = existingRoles?.map(r => r.role) || [];

for (const role of roles) {
  if (existingRoleNames.includes(role)) {
    console.log(`✓  Role already exists: ${role}`);
  } else {
    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({
        user_id: userId,
        role: role
      });

    if (roleError) {
      console.error(`❌ Failed to add role ${role}:`, roleError.message);
    } else {
      console.log(`✅ Added role: ${role}`);
    }
  }
}
console.log();

// Step 4: Create or get staff record
console.log('Step 4: Setting up staff record...');
const { data: existingStaff } = await supabase
  .from('staff')
  .select('id')
  .eq('user_id', userId)
  .single();

let staffId;
if (existingStaff) {
  staffId = existingStaff.id;
  const { error: updateError } = await supabase
    .from('staff')
    .update({
      name: fullName,
      email: email,
      hourly_rate: 50.00
    })
    .eq('id', staffId);

  if (updateError) {
    console.error('❌ Failed to update staff:', updateError.message);
  } else {
    console.log(`✅ Staff record updated: ${staffId}`);
  }
} else {
  const { data: staffData, error: staffError } = await supabase
    .from('staff')
    .insert({
      user_id: userId,
      name: fullName,
      email: email,
      hourly_rate: 50.00,
      zzp: false
    })
    .select()
    .single();

  if (staffError) {
    console.error('❌ Failed to create staff record:', staffError.message);
  } else {
    staffId = staffData.id;
    console.log(`✅ Staff record created: ${staffId}`);
  }
}
console.log();

// Step 5: Get all clients and grant access
console.log('Step 5: Configuring client access...');
const { data: clients, error: clientsError } = await supabase
  .from('clients')
  .select('id, name');

if (clientsError) {
  console.error('❌ Failed to fetch clients:', clientsError.message);
  process.exit(1);
}

console.log(`Found ${clients.length} clients. Granting access...\n`);

// Get existing client access
const { data: existingAccess } = await supabase
  .from('client_access')
  .select('client_id')
  .eq('user_id', userId);

const existingClientIds = existingAccess?.map(a => a.client_id) || [];

for (const client of clients) {
  if (existingClientIds.includes(client.id)) {
    console.log(`✓  Already has access to: ${client.name}`);
  } else {
    const { error: accessError } = await supabase
      .from('client_access')
      .insert({
        client_id: client.id,
        user_id: userId,
        access_level: 'ADMIN'
      });

    if (accessError) {
      console.error(`❌ Failed to grant access to ${client.name}:`, accessError.message);
    } else {
      console.log(`✅ Granted ADMIN access to: ${client.name}`);
    }
  }
}

console.log('\n✅ Multi-portal admin user ready!\n');
console.log('═══════════════════════════════════════════════');
console.log('📧 Email:    admin@voormanapp.demo');
console.log('🔑 Password: Demo123456');
console.log('👤 Name:     Admin User');
console.log('🎭 Roles:    ADMIN, OFFICE, FOREMAN, CLIENT');
console.log(`🆔 User ID:  ${userId}`);
console.log(`👷 Staff ID: ${staffId || 'N/A'}`);
console.log(`🏢 Clients:  Access to all ${clients.length} clients`);
console.log('═══════════════════════════════════════════════');
console.log('\n🌐 You can now login at:');
console.log('   - Client Portal: http://localhost:8080/portal/login');
console.log('   - Main Auth: http://localhost:8080/auth');

process.exit(0);
