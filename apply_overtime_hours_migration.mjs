#!/usr/bin/env node

/**
 * Apply overtime_hours table migration to cloud Supabase
 * Migration: 20250125000001_create_overtime_hours_table.sql
 */

import pkg from 'pg';
const { Client } = pkg;
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cloud Supabase PostgreSQL connection
const DATABASE_URL = 'postgresql://postgres.hongpvcebredljrxtjsi:Martienenanja1!@aws-0-eu-central-1.pooler.supabase.com:6543/postgres';

async function main() {
  console.log('🚀 Applying overtime_hours table migration to cloud Supabase...\n');

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Supabase requires SSL
  });

  try {
    // Connect to database
    console.log('🔌 Connecting to cloud Supabase PostgreSQL...');
    await client.connect();
    console.log('✅ Connected!\n');

    // Read the migration file
    const migrationPath = join(__dirname, 'supabase', 'migrations', '20250125000001_create_overtime_hours_table.sql');
    console.log(`📄 Reading migration: ${migrationPath}`);
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    // Execute the migration
    console.log('⚙️  Executing migration SQL...\n');
    await client.query(migrationSQL);
    console.log('✅ Migration executed successfully!\n');

    // Verify the table exists
    console.log('🔍 Verifying overtime_hours table structure...');
    const result = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'overtime_hours'
      ORDER BY ordinal_position;
    `);

    if (result.rows.length === 0) {
      console.error('❌ Table overtime_hours not found!');
      process.exit(1);
    }

    console.log('✅ Table overtime_hours created successfully!\n');
    console.log('📊 Table structure:');
    console.log('   Columns:');
    result.rows.forEach(col => {
      console.log(`     - ${col.column_name} (${col.data_type})`);
    });

    // Check if 'confirmed' column exists (NOT confirmed_at)
    const confirmedCol = result.rows.find(r => r.column_name === 'confirmed');
    if (confirmedCol) {
      console.log('\n✅ CONFIRMED: "confirmed" column exists (BOOLEAN) ✓');
    } else {
      console.error('\n❌ ERROR: "confirmed" column not found!');
    }

    const confirmedAtCol = result.rows.find(r => r.column_name === 'confirmed_at');
    if (confirmedAtCol) {
      console.error('\n⚠️  WARNING: "confirmed_at" column exists (should NOT exist)');
    } else {
      console.log('✅ CONFIRMED: "confirmed_at" column does NOT exist ✓');
    }

    console.log('\n✨ Migration complete!');
    console.log('\n📝 Next steps:');
    console.log('   1. Regenerate TypeScript types: npm run supabase:types');
    console.log('   2. Test timesheet save functionality\n');

  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error('   Error details:', err);

    console.error('\n💡 Troubleshooting:');
    console.log('   1. Check database connection');
    console.log('   2. Verify migration SQL syntax');
    console.log('   3. Or apply manually via Supabase Dashboard SQL Editor');
    console.log('      URL: https://hongpvcebredljrxtjsi.supabase.co/project/hongpvcebredljrxtjsi/sql/new');

    process.exit(1);
  } finally {
    await client.end();
    console.log('🔌 Database connection closed.');
  }
}

main();
