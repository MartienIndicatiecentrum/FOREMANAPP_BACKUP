import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const KEEP_EMAIL = 'martienstrik@hotmail.com';

async function listUsersToDelete() {
  console.log('📋 Listing all users...\n');

  try {
    // Get all auth users
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error('❌ Error fetching users:', authError.message);
      return;
    }

    const usersToKeep = [];
    const usersToDelete = [];

    for (const user of authData.users) {
      if (user.email === KEEP_EMAIL) {
        usersToKeep.push(user);
      } else {
        usersToDelete.push(user);
      }
    }

    console.log('✅ GEBRUIKER DIE BEHOUDEN BLIJFT:\n');
    usersToKeep.forEach(u => {
      console.log(`   📌 ${u.email} (ID: ${u.id})`);
    });

    console.log('\n❌ GEBRUIKERS DIE VERWIJDERD ZULLEN WORDEN:\n');
    usersToDelete.forEach(u => {
      console.log(`   🗑️  ${u.email} (ID: ${u.id})`);
    });

    console.log('\n' + '='.repeat(80));
    console.log(`\n📊 SAMENVATTING:`);
    console.log(`   ✅ Behouden: ${usersToKeep.length} gebruiker(s)`);
    console.log(`   ❌ Verwijderen: ${usersToDelete.length} gebruiker(s)`);
    console.log(`   📋 Totaal: ${authData.users.length} gebruiker(s)`);
    console.log('\n' + '='.repeat(80));

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

listUsersToDelete();
