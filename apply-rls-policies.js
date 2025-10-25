import pkg from 'pg';
import fs from 'fs';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function applyRLSPolicies() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get all tables in public schema
    const { rows: tables } = await client.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `);

    console.log(`\n📋 Found ${tables.length} tables in public schema`);

    // Enable RLS on all tables
    console.log('\n🔒 Enabling RLS on all tables...');
    for (const table of tables) {
      try {
        await client.query(`ALTER TABLE public.${table.tablename} ENABLE ROW LEVEL SECURITY;`);
        console.log(`  ✓ ${table.tablename}`);
      } catch (e) {
        console.log(`  ⚠️  ${table.tablename}: ${e.message}`);
      }
    }

    // Apply RLS policies from SQL file
    console.log('\n📄 Applying RLS policies from add-rls-policies.sql...');
    const rlsSQL = fs.readFileSync('./add-rls-policies.sql', 'utf8');
    await client.query(rlsSQL);
    console.log('✅ RLS policies applied');

    // Verify policies were created
    console.log('\n🔍 Verifying policies...');
    const { rows: policies } = await client.query(`
      SELECT schemaname, tablename, policyname
      FROM pg_policies
      WHERE schemaname = 'public'
      ORDER BY tablename, policyname;
    `);

    console.log(`✅ Total policies created: ${policies.length}`);

    // Group by table
    const policiesByTable = {};
    policies.forEach(p => {
      if (!policiesByTable[p.tablename]) {
        policiesByTable[p.tablename] = [];
      }
      policiesByTable[p.tablename].push(p.policyname);
    });

    console.log('\n📊 Policies per table:');
    Object.keys(policiesByTable).sort().forEach(tablename => {
      console.log(`  ${tablename}: ${policiesByTable[tablename].length} policies`);
    });

    console.log('\n' + '='.repeat(60));
    console.log('🎉 RLS POLICIES SUCCESSFULLY APPLIED!');
    console.log('='.repeat(60));
    console.log('\n✅ All authenticated users now have full read/write access');
    console.log('✅ Frontend should now load data without 401 errors');
    console.log('\n🔗 Test at: http://localhost:8082/foreman');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
  }
}

applyRLSPolicies();
