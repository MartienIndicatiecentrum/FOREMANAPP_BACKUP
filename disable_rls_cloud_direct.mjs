import pg from 'pg';

const { Client } = pg;

// Cloud Supabase connection string
const connectionString = 'postgresql://postgres.hongpvcebredljrxtjsi:Martienenanja1!@aws-0-eu-central-1.pooler.supabase.com:6543/postgres';

const client = new Client({ connectionString });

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

try {
  console.log('Connecting to cloud database...');
  await client.connect();
  console.log('✅ Connected to cloud Supabase\n');

  console.log(`Disabling RLS on ${tables.length} tables...\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const table of tables) {
    try {
      await client.query(`ALTER TABLE public.${table} DISABLE ROW LEVEL SECURITY;`);
      console.log(`✅ ${table}`);
      successCount++;
    } catch (err) {
      console.log(`❌ ${table}: ${err.message}`);
      errorCount++;
    }
  }

  console.log('\n═══════════════════════════════════════════════\n');
  console.log('Verifying RLS status...\n');

  // Verify RLS is disabled
  const result = await client.query(`
    SELECT
      schemaname,
      tablename,
      rowsecurity as rls_enabled
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename = ANY($1)
    ORDER BY tablename;
  `, [tables]);

  const rlsEnabled = result.rows.filter(t => t.rls_enabled);
  const rlsDisabled = result.rows.filter(t => !t.rls_enabled);

  console.log(`✅ RLS DISABLED: ${rlsDisabled.length} tables`);
  if (rlsDisabled.length > 0 && rlsDisabled.length <= 10) {
    rlsDisabled.forEach(t => console.log(`   - ${t.tablename}`));
  } else if (rlsDisabled.length > 10) {
    console.log(`   (${rlsDisabled.length} tables - too many to list)`);
  }

  if (rlsEnabled.length > 0) {
    console.log(`\n⚠️  RLS STILL ENABLED: ${rlsEnabled.length} tables`);
    rlsEnabled.forEach(t => console.log(`   - ${t.tablename}`));
  }

  console.log('\n═══════════════════════════════════════════════\n');
  console.log('📋 SUMMARY\n');
  console.log(`✅ Success: ${successCount} tables`);
  console.log(`❌ Errors: ${errorCount} tables`);
  console.log(`📊 RLS Disabled: ${rlsDisabled.length}/${tables.length} tables`);
  console.log('\n⚠️  WARNING: RLS is now disabled on cloud database!');
  console.log('📝 This is TEMPORARY for testing only');
  console.log('🔒 Run enable_rls_cloud_direct.mjs to restore RLS when done\n');
  console.log('🧪 You can now test login at: http://localhost:8080/portal/login');
  console.log('   Email: admin@voormanapp.demo');
  console.log('   Password: Demo123456\n');

} catch (error) {
  console.error('\n❌ Error:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
} finally {
  await client.end();
}
