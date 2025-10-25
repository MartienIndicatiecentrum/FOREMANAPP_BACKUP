import pkg from 'pg';
import fs from 'fs';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function applySchema() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Read the main migration file
    const migrationSQL = fs.readFileSync('./supabase/migrations/20251020200000_clean_voormanapp_migration.sql', 'utf8');

    console.log('\n📄 Applying full schema migration...');
    console.log('   This may take a moment...\n');

    // Execute the migration
    await client.query(migrationSQL);

    console.log('✅ Schema migration applied successfully!');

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

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.message.includes('already exists')) {
      console.log('\n⚠️  Some objects already exist. This is OK for testing.');
      console.log('   Continuing with setup...');
    } else {
      throw error;
    }
  } finally {
    await client.end();
  }
}

applySchema();
