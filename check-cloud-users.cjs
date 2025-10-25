const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function checkUsers() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('📋 Checking users in cloud database...\n');

  // Check client portal users
  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('*')
    .limit(10);

  if (portalError) {
    console.log('⚠️  Client portal users error:', portalError.message);
  } else {
    console.log('👥 Client Portal Users:', portalUsers?.length || 0);
    if (portalUsers?.length > 0) {
      portalUsers.forEach(u => {
        console.log(`   - ${u.email} (${u.full_name || 'No name'}) - Active: ${u.is_active}`);
      });
    }
  }

  console.log('');

  // Check user_roles
  const { data: roles, error: rolesError } = await supabase
    .from('user_roles')
    .select('*')
    .limit(10);

  if (rolesError) {
    console.log('⚠️  User roles error:', rolesError.message);
  } else {
    console.log('🎭 User Roles:', roles?.length || 0);
    if (roles?.length > 0) {
      roles.forEach(r => {
        console.log(`   - User: ${r.user_id}, Role: ${r.role}`);
      });
    }
  }

  console.log('');

  // Check clients
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('*')
    .limit(5);

  if (clientsError) {
    console.log('⚠️  Clients error:', clientsError.message);
  } else {
    console.log('🏢 Clients:', clients?.length || 0);
    if (clients?.length > 0) {
      clients.forEach(c => {
        console.log(`   - ${c.name} (${c.email || 'No email'})`);
      });
    }
  }

  console.log('');

  // Check client_access
  const { data: access, error: accessError } = await supabase
    .from('client_access')
    .select('*')
    .limit(10);

  if (accessError) {
    console.log('⚠️  Client access error:', accessError.message);
  } else {
    console.log('🔑 Client Access:', access?.length || 0);
    if (access?.length > 0) {
      access.forEach(a => {
        console.log(`   - User: ${a.user_id}, Client: ${a.client_id}, Level: ${a.access_level}`);
      });
    }
  }
}

checkUsers().catch(console.error);
