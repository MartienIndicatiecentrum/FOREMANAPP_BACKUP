const { Client } = require('pg');

const client = new Client({
  host: '127.0.0.1',
  port: 54322,
  database: 'postgres',
  user: 'postgres',
  password: 'postgres'
});

async function checkRoles() {
  try {
    await client.connect();

    // Get the check constraint definition
    const result = await client.query(`
      SELECT
        conname AS constraint_name,
        pg_get_constraintdef(oid) AS constraint_definition
      FROM pg_constraint
      WHERE conrelid = 'public.user_roles'::regclass
        AND contype = 'c'
    `);

    console.log('user_roles check constraints:');
    result.rows.forEach(r => {
      console.log('  Constraint:', r.constraint_name);
      console.log('  Definition:', r.constraint_definition);
    });

    await client.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkRoles();
