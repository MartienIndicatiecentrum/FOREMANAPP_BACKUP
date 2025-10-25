import pkg from 'pg';
import fs from 'fs';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function resetAndApply() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Drop all existing tables in public schema
    console.log('\n🗑️  Dropping existing tables...');
    await client.query(`
      DROP SCHEMA IF EXISTS public CASCADE;
      CREATE SCHEMA public;
      GRANT ALL ON SCHEMA public TO postgres;
      GRANT ALL ON SCHEMA public TO public;
    `);
    console.log('✅ Public schema reset');

    // Drop kantoor schema if exists
    await client.query(`DROP SCHEMA IF EXISTS kantoor CASCADE;`);
    console.log('✅ Kantoor schema dropped');

    // Read and apply the main migration
    const migrationSQL = fs.readFileSync('./supabase/migrations/20251020200000_clean_voormanapp_migration.sql', 'utf8');

    console.log('\n📄 Applying full schema migration...');
    await client.query(migrationSQL);
    console.log('✅ Schema migration applied!');

    // Check what tables we have now
    const { rows: tables } = await client.query(`
      SELECT schemaname, tablename
      FROM pg_tables
      WHERE schemaname IN ('public', 'kantoor')
      ORDER BY schemaname, tablename;
    `);

    console.log('\n📋 Database tables:');
    let currentSchema = '';
    tables.forEach(t => {
      if (t.schemaname !== currentSchema) {
        console.log(`\n  ${t.schemaname} schema:`);
        currentSchema = t.schemaname;
      }
      console.log(`    - ${t.tablename}`);
    });

    console.log(`\n✅ Total tables: ${tables.length}`);

    // Disable RLS on all tables
    console.log('\n🔓 Disabling RLS policies...');
    for (const table of tables) {
      try {
        await client.query(`ALTER TABLE ${table.schemaname}.${table.tablename} DISABLE ROW LEVEL SECURITY;`);
      } catch (e) {
        // Ignore errors
      }
    }
    console.log('✅ RLS disabled on all tables');

    console.log('\n' + '='.repeat(60));
    console.log('🎉 DATABASE SCHEMA READY!');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
  }
}

resetAndApply();
