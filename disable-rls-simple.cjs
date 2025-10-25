const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function disableRLS() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  console.log('🚨 Disabling RLS on all tables for testing...\n');

  const tables = [
    'clients',
    'projects',
    'locations',
    'staff',
    'functions',
    'machines',
    'rate_cards',
    'profiles',
    'user_roles',
    'timesheets',
    'timesheet_entries',
    'machine_usage',
    'overtime_hours',
    'weekly_statements',
    'work_orders',
    'work_order_signatures',
    'client_portal_users',
    'client_access',
    'user_client_access',
    'pdf_configuration'
  ];

  let successCount = 0;
  let failureCount = 0;

  for (const table of tables) {
    const query = `ALTER TABLE public.${table} DISABLE ROW LEVEL SECURITY;`;
    console.log(`🔄 Disabling RLS on: ${table}`);

    try {
      const { error } = await supabase.rpc('query', { query_text: query });

      if (error) {
        // Try alternative method - use from().select() to check if table exists
        const { error: checkError } = await supabase.from(table).select('count', { count: 'exact', head: true });

        if (!checkError) {
          console.log(`   ⚠️  Could not disable RLS (table may not support it or already disabled)`);
          failureCount++;
        } else {
          console.log(`   ❌ Table doesn't exist or access denied`);
          failureCount++;
        }
      } else {
        console.log(`   ✅ RLS disabled successfully`);
        successCount++;
      }
    } catch (err) {
      console.log(`   ⚠️  ${err.message}`);
      failureCount++;
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Success: ${successCount} tables`);
  console.log(`   ⚠️  Warnings/Failures: ${failureCount} tables`);
  console.log(`\n⚠️  WARNING: RLS is now disabled - all data is accessible without restrictions`);
  console.log(`📝 Remember to re-enable RLS after testing`);
}

disableRLS().catch(console.error);
