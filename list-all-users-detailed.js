import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function listAllUsersDetailed() {
  console.log('📋 Listing all users with profiles...\n');

  try {
    // Get all auth users
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error('❌ Error fetching users:', authError.message);
      return;
    }

    // Get all profiles
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*');

    // Get all user roles
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*');

    console.log('👥 ALL USERS:\n');

    for (const user of authData.users) {
      const profile = profiles?.find(p => p.id === user.id);
      const userRoles = roles?.filter(r => r.user_id === user.id).map(r => r.role) || [];

      console.log(`📧 Email: ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Naam: ${profile?.full_name || 'Geen naam'}`);
      console.log(`   Rollen: ${userRoles.length > 0 ? userRoles.join(', ') : 'Geen rollen'}`);
      console.log('');
    }

    console.log('='.repeat(80));
    console.log(`\n📊 Totaal: ${authData.users.length} gebruiker(s)\n`);

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

listAllUsersDetailed();
