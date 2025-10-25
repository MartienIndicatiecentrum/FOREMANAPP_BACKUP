import pg from 'pg';

const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

console.log('🚀 Creating admin user for LOCAL database via PostgreSQL...\n');

const email = 'admin@voormanapp.demo';
const password = 'Demo123456';
const fullName = 'Admin User';

try {
  await client.connect();
  console.log('✅ Connected to PostgreSQL\n');

  // Step 1: Create auth user
  console.log('Step 1: Creating auth user...');

  // Check if user exists
  const checkUser = await client.query(
    `SELECT id FROM auth.users WHERE email = $1`,
    [email]
  );

  let userId;

  if (checkUser.rows.length > 0) {
    userId = checkUser.rows[0].id;
    console.log(`✅ User already exists: ${userId}`);

    // Update password
    await client.query(
      `UPDATE auth.users
       SET encrypted_password = crypt($1, gen_salt('bf')),
           updated_at = NOW(),
           email_confirmed_at = NOW()
       WHERE id = $2`,
      [password, userId]
    );
    console.log('✅ Password updated');
  } else {
    // Create new user
    const createUserResult = await client.query(
      `INSERT INTO auth.users (
        instance_id, id, aud, role, email,
        encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at,
        confirmation_token, email_change,
        email_change_token_new, recovery_token
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        gen_random_uuid(),
        'authenticated', 'authenticated', $1,
        crypt($2, gen_salt('bf')), NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        $3::jsonb,
        NOW(), NOW(),
        '', '', '', ''
      ) RETURNING id`,
      [email, password, JSON.stringify({ full_name: fullName })]
    );

    userId = createUserResult.rows[0].id;
    console.log(`✅ Auth user created: ${userId}`);
  }

  // Step 2: Create profile
  console.log('\nStep 2: Creating profile...');
  await client.query(
    `INSERT INTO public.profiles (id, email, full_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       email = EXCLUDED.email`,
    [userId, email, fullName]
  );
  console.log('✅ Profile created/updated');

  // Step 3: Add user roles
  console.log('\nStep 3: Adding user roles...');
  const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];

  for (const role of roles) {
    try {
      await client.query(
        `INSERT INTO public.user_roles (user_id, role)
         VALUES ($1, $2)
         ON CONFLICT (user_id, role) DO NOTHING`,
        [userId, role]
      );
      console.log(`✅ Added role: ${role}`);
    } catch (err) {
      console.log(`⚠️  Role ${role}:`, err.message);
    }
  }

  // Step 4: Create staff record
  console.log('\nStep 4: Creating staff record...');
  const staffResult = await client.query(
    `INSERT INTO public.staff (user_id, name, email, hourly_rate, zzp)
     VALUES ($1, $2, $3, 50.00, false)
     ON CONFLICT (user_id) DO UPDATE SET
       name = EXCLUDED.name,
       email = EXCLUDED.email,
       hourly_rate = EXCLUDED.hourly_rate
     RETURNING id`,
    [userId, fullName, email]
  );
  const staffId = staffResult.rows[0].id;
  console.log(`✅ Staff record created: ${staffId}`);

  // Step 5: Grant client access
  console.log('\nStep 5: Granting client access...');
  const clients = await client.query('SELECT id, name FROM public.clients');

  console.log(`Found ${clients.rows.length} clients`);

  for (const clientRow of clients.rows) {
    try {
      await client.query(
        `INSERT INTO public.client_access (client_id, user_id, access_level)
         VALUES ($1, $2, 'ADMIN')
         ON CONFLICT (client_id, user_id) DO UPDATE SET
           access_level = EXCLUDED.access_level`,
        [clientRow.id, userId]
      );
      console.log(`✅ Access granted to: ${clientRow.name}`);
    } catch (err) {
      console.log(`⚠️  Access to ${clientRow.name}:`, err.message);
    }
  }

  console.log('\n✅ Multi-portal admin user ready!\n');
  console.log('═══════════════════════════════════════════════');
  console.log('📧 Email:    admin@voormanapp.demo');
  console.log('🔑 Password: Demo123456');
  console.log('👤 Name:     Admin User');
  console.log('🎭 Roles:    ADMIN, OFFICE, FOREMAN, CLIENT');
  console.log(`🆔 User ID:  ${userId}`);
  console.log(`👷 Staff ID: ${staffId}`);
  console.log(`🏢 Clients:  Access to ${clients.rows.length} clients`);
  console.log('═══════════════════════════════════════════════');
  console.log('\n🌐 Login URLs:');
  console.log('   - Client Portal: http://localhost:8080/portal/login');
  console.log('   - Main Auth:     http://localhost:8080/auth');

} catch (error) {
  console.error('\n❌ Error:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
} finally {
  await client.end();
}
