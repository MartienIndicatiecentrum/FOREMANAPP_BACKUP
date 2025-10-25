import pg from 'pg';
import { readFileSync } from 'fs';

const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

console.log('🚀 Creating admin user via direct PostgreSQL connection...\n');

try {
  await client.connect();
  console.log('✅ Connected to database\n');

  // Read SQL file
  const sql = readFileSync('create_local_admin.sql', 'utf8');

  // Split into individual statements (simplified)
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('\\'));

  console.log(`Executing ${statements.length} SQL statements...\n`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    if (stmt.includes('INSERT') || stmt.includes('SELECT')) {
      try {
        const result = await client.query(stmt);
        if (result.rows && result.rows.length > 0) {
          console.log(`Statement ${i + 1}:`, result.rows);
        }
      } catch (err) {
        console.log(`Statement ${i + 1} warning:`, err.message);
      }
    }
  }

  console.log('\n✅ Admin user setup complete!\n');
  console.log('═══════════════════════════════════════════════');
  console.log('📧 Email:    admin@voormanapp.demo');
  console.log('🔑 Password: Demo123456');
  console.log('👤 Name:     Admin User');
  console.log('🎭 Roles:    ADMIN, OFFICE, FOREMAN, CLIENT');
  console.log('═══════════════════════════════════════════════');
  console.log('🌐 Login at: http://localhost:8080/portal/login');

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
} finally {
  await client.end();
}
