const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const client = new Client({
  host: '127.0.0.1',
  port: 54322,
  database: 'postgres',
  user: 'postgres',
  password: 'postgres'
});

async function removeConstraint() {
  try {
    await client.connect();
    console.log('🔗 Connected to local Supabase database');

    // Read the SQL file
    const sqlPath = path.join(__dirname, 'remove-foreman-fk-constraint.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('📄 Executing SQL migration...');
    const result = await client.query(sql);

    console.log('✅ Foreign key constraint removed successfully!');
    console.log('📊 Verification query result:', result.rows);

    await client.end();
    console.log('✅ Migration complete!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

removeConstraint();
