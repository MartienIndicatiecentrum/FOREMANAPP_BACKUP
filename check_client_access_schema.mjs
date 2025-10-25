import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, serviceRoleKey);

console.log('🔍 Checking client_access schema...\n');

// Check if client_access table exists
const tables = ['client_access', 'user_client_access', 'client_portal_users'];

for (const table of tables) {
  const { data, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.log(`❌ Table "${table}" does not exist or not accessible`);
    console.log(`   Error: ${error.message}\n`);
  } else {
    console.log(`✅ Table "${table}" exists (${data?.length || 0} records)\n`);
  }
}

// Try to get user_id reference to profiles
console.log('🔍 Checking if we should use profiles foreign key...\n');

const { data: profiles } = await supabase
  .from('profiles')
  .select('id')
  .limit(1);

if (profiles && profiles.length > 0) {
  console.log('✅ profiles table exists and has records');
  console.log('   We should reference profiles.id for user_id\n');
} else {
  console.log('⚠️  profiles table is empty\n');
}

process.exit(0);
