import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Users zonder roles die we moeten fixen
const USERS_TO_FIX = [
  { email: 'martienstrik@hotmail.com', id: '147821af-bd3b-4251-9c01-3b77b10d3cad', role: 'ADMIN' },
  { email: 'martienstrik@hotmail.coms', id: 'b75997db-313d-45a3-87c5-ded74307c1e5', role: 'ADMIN' },
  { email: 'martienstrik1975@gmail.com', id: 'ec8f5a5c-88af-45ab-a56c-e10173938199', role: 'ADMIN' },
  { email: 'admin@admin.nl', id: '49c126ae-6172-4083-87b9-f3bc83deafbc', role: 'ADMIN' },
  { email: 'info@simvr.nl', id: 'b342de7f-4397-4a93-bc08-37aa852b149e', role: 'OFFICE' },
  { email: 'info@simvr.nla', id: 'b2e2d8d6-5e5d-4bf1-99f1-665b67f9d182', role: 'OFFICE' },
  { email: 'anjakats@hotmail.com', id: '41df0a3f-67d0-43bc-acfc-582f7a1679ee', role: 'OFFICE' },
  { email: 'anjakats@hotmail.comd', id: 'cb592cf3-e456-4b37-b070-546c72778ffd', role: 'OFFICE' },
  { email: 'jajansen@test.nl', id: 'de8b9aac-972b-4f66-b0bb-e0c8a3fbeeb5', role: 'FOREMAN' },
];

async function assignRoles() {
  console.log('🔧 Assigning roles to users without roles...\n');

  let successCount = 0;
  let errorCount = 0;

  for (const user of USERS_TO_FIX) {
    console.log(`📝 Assigning ${user.role} to ${user.email}...`);

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .insert({
          user_id: user.id,
          role: user.role
        });

      if (error) {
        console.error(`   ❌ Error: ${error.message}`);
        errorCount++;
      } else {
        console.log(`   ✅ Success!`);
        successCount++;
      }
    } catch (err) {
      console.error(`   ❌ Unexpected error: ${err.message}`);
      errorCount++;
    }

    console.log('');
  }

  console.log('=' .repeat(80));
  console.log(`\n📊 SUMMARY:`);
  console.log(`   ✅ Successfully assigned: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);
  console.log(`   Total processed: ${USERS_TO_FIX.length}`);
  console.log('\n✨ Done! Users should now be able to log in.\n');
}

assignRoles();
