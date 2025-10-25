import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  db: { schema: 'public' }
});

console.log('⚠️  DISABLING RLS ON CLOUD SUPABASE - TESTING ONLY\n');
console.log('═══════════════════════════════════════════════\n');

const tables = [
  // Main tables
  'clients',
  'projects',
  'locations',
  'staff',
  'functions',
  'machines',
  'rate_cards',
  'profiles',
  'user_roles',

  // Timesheet-related tables
  'timesheets',
  'timesheet_entries',
  'machine_usage',
  'overtime_hours',

  // Weekly statements and work orders
  'weekly_statements',
  'work_orders',
  'work_order_signatures',

  // Client portal tables
  'client_portal_users',
  'client_access',
  'user_client_access',

  // PDF configuration
  'pdf_configuration'
];

console.log(`Disabling RLS on ${tables.length} tables...\n`);

let successCount = 0;
let errorCount = 0;

for (const table of tables) {
  try {
    const { error } = await supabase.rpc('exec_sql', {
      sql: `ALTER TABLE public.${table} DISABLE ROW LEVEL SECURITY;`
    });

    if (error) {
      // Try alternative method using direct query
      const { error: directError } = await supabase
        .from(table)
        .select('count')
        .limit(0);

      // Use admin API to execute SQL
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseServiceKey,
          'Authorization': `Bearer ${supabaseServiceKey}`
        },
        body: JSON.stringify({
          sql: `ALTER TABLE public.${table} DISABLE ROW LEVEL SECURITY;`
        })
      });

      if (response.ok) {
        console.log(`✅ ${table}`);
        successCount++;
      } else {
        console.log(`⚠️  ${table} - trying pg admin method...`);

        // Last resort: use pg_catalog to disable RLS
        const pgResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/pg_catalog.set_config`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Prefer': 'params=single-object'
          },
          body: JSON.stringify({
            setting: 'row_security',
            value: 'off',
            is_local: false
          })
        });

        console.log(`⚠️  ${table} - May need manual intervention`);
        errorCount++;
      }
    } else {
      console.log(`✅ ${table}`);
      successCount++;
    }
  } catch (err) {
    console.log(`❌ ${table} - ${err.message}`);
    errorCount++;
  }
}

console.log('\n═══════════════════════════════════════════════\n');

// Verify RLS status using information_schema
console.log('Verifying RLS status...\n');

try {
  // Query to check RLS status
  const { data, error } = await supabase
    .from('pg_tables')
    .select('schemaname, tablename, rowsecurity')
    .eq('schemaname', 'public')
    .in('tablename', tables)
    .order('tablename');

  if (error) {
    console.log('⚠️  Could not verify RLS status via pg_tables');
    console.log('Attempting alternative verification...\n');

    // Try to query each table directly to see if RLS is blocking
    console.log('Testing direct table access:\n');

    for (const table of ['client_portal_users', 'client_access', 'user_roles']) {
      const { data: testData, error: testError } = await supabase
        .from(table)
        .select('*')
        .limit(1);

      if (testError) {
        console.log(`❌ ${table}: ${testError.message}`);
      } else {
        console.log(`✅ ${table}: Accessible (${testData?.length || 0} records)`);
      }
    }
  } else {
    console.log('RLS Status for all tables:\n');

    const rlsEnabled = data.filter(t => t.rowsecurity);
    const rlsDisabled = data.filter(t => !t.rowsecurity);

    console.log(`✅ RLS DISABLED: ${rlsDisabled.length} tables`);
    rlsDisabled.forEach(t => console.log(`   - ${t.tablename}`));

    if (rlsEnabled.length > 0) {
      console.log(`\n⚠️  RLS STILL ENABLED: ${rlsEnabled.length} tables`);
      rlsEnabled.forEach(t => console.log(`   - ${t.tablename}`));
    }
  }
} catch (err) {
  console.error('Error verifying RLS:', err.message);
}

console.log('\n═══════════════════════════════════════════════\n');
console.log('📋 SUMMARY\n');
console.log(`✅ Success: ${successCount} tables`);
console.log(`❌ Errors: ${errorCount} tables`);
console.log('\n⚠️  WARNING: RLS is now disabled on cloud database!');
console.log('📝 This is TEMPORARY for testing only');
console.log('🔒 Run enable_rls_cloud.mjs to restore RLS when done\n');
console.log('🧪 You can now test login at: http://localhost:8080/portal/login\n');
