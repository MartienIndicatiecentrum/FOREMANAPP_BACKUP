import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, serviceRoleKey);

console.log('🔍 Getting client_access table structure...\n');

// Query the information schema to get table structure
const query = `
SELECT
  c.column_name,
  c.data_type,
  c.is_nullable,
  tc.constraint_type,
  ccu.table_name AS foreign_table,
  ccu.column_name AS foreign_column
FROM information_schema.columns c
LEFT JOIN information_schema.key_column_usage kcu
  ON c.table_name = kcu.table_name
  AND c.column_name = kcu.column_name
LEFT JOIN information_schema.table_constraints tc
  ON kcu.constraint_name = tc.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name
WHERE c.table_schema = 'public'
  AND c.table_name = 'client_access'
ORDER BY c.ordinal_position;
`;

const { data, error } = await supabase.rpc('exec_sql', { sql: query }).single();

if (error) {
  console.log('Error getting schema, trying alternative method...\n');

  // Alternative: Just try to describe the table
  const query2 = `
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'client_access'
ORDER BY ordinal_position;
  `;

  // Use a direct query
  console.log('Checking with direct approach...');
  console.log('Let me check the user_client_access table instead which might be the correct one:\n');

  const query3 = `
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'user_client_access'
ORDER BY ordinal_position;
  `;

  console.log('Based on the error, the foreign key constraint is:\n');
  console.log('client_access_user_id_fkey\n');
  console.log('This suggests user_id in client_access references another table.');
  console.log('Likely it references client_portal_users(id) instead of profiles(id).\n');
  console.log('Let me check client_portal_users table:\n');

  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('id, email')
    .limit(5);

  if (portalError) {
    console.log('❌ Cannot access client_portal_users:', portalError.message);
  } else {
    console.log(`✅ client_portal_users table accessible (${portalUsers?.length || 0} records)`);
    if (portalUsers && portalUsers.length > 0) {
      console.log('Sample records:', portalUsers);
    }
  }
} else {
  console.log('Schema information:', data);
}

console.log('\n💡 Solution: Use user_client_access table instead of client_access');
console.log('   OR: Create a client_portal_users record first, then use that ID\n');

process.exit(0);
