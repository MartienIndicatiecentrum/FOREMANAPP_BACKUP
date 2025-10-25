import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const email = 'admin@voormanapp.demo';
const userId = 'f58e0a05-6060-48d8-be02-a0bc4131c263';
const fullName = 'Admin User';

console.log('🔧 Fixing client access for admin user...\n');

// Step 1: Create or get client_portal_users record
console.log('Step 1: Setting up client_portal_users record...');
const { data: existingPortalUser } = await supabase
  .from('client_portal_users')
  .select('id')
  .eq('id', userId)
  .single();

let portalUserId;
if (existingPortalUser) {
  portalUserId = existingPortalUser.id;
  console.log(`✅ Found existing client_portal_users record: ${portalUserId}`);
} else {
  const { data: newPortalUser, error: portalError } = await supabase
    .from('client_portal_users')
    .insert({
      id: userId,
      email: email,
      full_name: fullName,
      company_name: 'Voormanapp Admin',
      is_active: true
    })
    .select()
    .single();

  if (portalError) {
    console.error('❌ Failed to create client_portal_users:', portalError.message);
    process.exit(1);
  }

  portalUserId = newPortalUser.id;
  console.log(`✅ Created client_portal_users record: ${portalUserId}`);
}
console.log();

// Step 2: Get all clients
console.log('Step 2: Getting all clients...');
const { data: clients, error: clientsError } = await supabase
  .from('clients')
  .select('id, name');

if (clientsError) {
  console.error('❌ Failed to fetch clients:', clientsError.message);
  process.exit(1);
}

console.log(`✅ Found ${clients.length} clients\n`);

// Step 3: Grant access via client_access (using portal user ID)
console.log('Step 3: Granting access via client_access...');

// Get existing access
const { data: existingAccess } = await supabase
  .from('client_access')
  .select('client_id')
  .eq('user_id', portalUserId);

const existingClientIds = existingAccess?.map(a => a.client_id) || [];

for (const client of clients) {
  if (existingClientIds.includes(client.id)) {
    console.log(`✓  Already has access to: ${client.name}`);
  } else {
    const { error: accessError } = await supabase
      .from('client_access')
      .insert({
        client_id: client.id,
        user_id: portalUserId,
        access_level: 'ADMIN'
      });

    if (accessError) {
      console.error(`❌ Failed to grant access to ${client.name}:`, accessError.message);
    } else {
      console.log(`✅ Granted ADMIN access to: ${client.name}`);
    }
  }
}
console.log();

// Step 4: Also add to user_client_access (alternative table)
console.log('Step 4: Adding to user_client_access (for redundancy)...');

// Get existing user_client_access
const { data: existingUserAccess } = await supabase
  .from('user_client_access')
  .select('client_id')
  .eq('user_id', userId);

const existingUserClientIds = existingUserAccess?.map(a => a.client_id) || [];

for (const client of clients) {
  if (existingUserClientIds.includes(client.id)) {
    console.log(`✓  Already in user_client_access: ${client.name}`);
  } else {
    const { error: userAccessError } = await supabase
      .from('user_client_access')
      .insert({
        user_id: userId,
        client_id: client.id,
        can_approve: true,
        can_reject: true,
        can_view_history: true
      });

    if (userAccessError) {
      console.error(`❌ Failed to add user_client_access for ${client.name}:`, userAccessError.message);
    } else {
      console.log(`✅ Added to user_client_access: ${client.name}`);
    }
  }
}

console.log('\n✅ Client access configuration complete!\n');
console.log('═══════════════════════════════════════════════');
console.log(`🆔 Auth User ID:          ${userId}`);
console.log(`🔑 Portal User ID:        ${portalUserId}`);
console.log(`🏢 Client Access Records: ${clients.length}`);
console.log('═══════════════════════════════════════════════');

process.exit(0);
