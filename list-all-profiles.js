import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function listAllProfiles() {
  console.log('👥 Listing all profiles/medewerkers...\n');

  try {
    // Get all profiles
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .order('full_name');

    if (profileError) {
      console.error('❌ Error fetching profiles:', profileError.message);
      return;
    }

    // Get all user roles
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*');

    // Get all auth users
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

    console.log('📋 ALLE MEDEWERKERS:\n');

    for (const profile of profiles) {
      const userRoles = roles?.filter(r => r.user_id === profile.id).map(r => r.role) || [];
      const authUser = authUsers?.users.find(u => u.id === profile.id);

      console.log(`👤 ${profile.full_name || 'Geen naam'}`);
      console.log(`   Email: ${authUser?.email || 'Onbekend'}`);
      console.log(`   ID: ${profile.id}`);
      console.log(`   Rollen: ${userRoles.length > 0 ? userRoles.join(', ') : 'Geen rollen'}`);
      console.log('');
    }

    console.log('='.repeat(80));
    console.log(`\n📊 Totaal: ${profiles.length} medewerker(s)\n`);

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

listAllProfiles();
