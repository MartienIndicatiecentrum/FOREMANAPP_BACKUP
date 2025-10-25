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

async function recreateAdminUser() {
  try {
    await client.connect();
    console.log('🔗 Connected to local Supabase database');

    // Read the SQL file
    const sqlPath = path.join(__dirname, 'recreate-admin-user.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('📄 Executing admin user creation SQL...');
    const result = await client.query(sql);

    console.log('✅ Admin user created successfully!');
    console.log('📊 Verification query result:');
    console.log(result.rows);

    await client.end();
    console.log('✅ Admin user setup complete!');
    console.log('');
    console.log('🔐 Login credentials:');
    console.log('   Email: admin@voormanapp.demo');
    console.log('   Password: Demo123456!');
    console.log('   Roles: admin, foreman, office');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

recreateAdminUser();
