import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function setup() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Check what tables exist
    const { rows: tables } = await client.query(`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `);
    console.log('\n📋 Existing tables:', tables.map(t => t.tablename).join(', '));

    // Disable RLS on all existing tables
    console.log('\n🔓 Disabling RLS policies...');
    for (const table of tables) {
      try {
        await client.query(`ALTER TABLE public.${table.tablename} DISABLE ROW LEVEL SECURITY;`);
        console.log(`  ✓ public.${table.tablename}`);
      } catch (e) {
        console.log(`  ⚠️  public.${table.tablename}: ${e.message}`);
      }
    }

    // Drop all RLS policies
    const { rows: policies } = await client.query(`
      SELECT schemaname, tablename, policyname
      FROM pg_policies
      WHERE schemaname IN ('public', 'kantoor');
    `);

    for (const policy of policies) {
      try {
        await client.query(`DROP POLICY IF EXISTS "${policy.policyname}" ON ${policy.schemaname}.${policy.tablename};`);
      } catch (e) {
        // Ignore errors
      }
    }
    console.log(`  ✓ Dropped ${policies.length} RLS policies`);

    // Create admin user
    console.log('\n👤 Creating admin user...');
    try {
      await client.query(`
        INSERT INTO auth.users (
          instance_id, id, aud, role, email, encrypted_password,
          email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
          created_at, updated_at, confirmation_token, recovery_token
        ) VALUES (
          '00000000-0000-0000-0000-000000000000',
          '11111111-1111-1111-1111-111111111111',
          'authenticated', 'authenticated', 'admin@voormanapp.demo',
          crypt('Demo123456!', gen_salt('bf')), NOW(),
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"full_name":"Admin Demo User"}'::jsonb,
          NOW(), NOW(), '', ''
        ) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
      `);

      await client.query(`
        INSERT INTO public.profiles (id, full_name, email)
        VALUES ('11111111-1111-1111-1111-111111111111', 'Admin Demo User', 'admin@voormanapp.demo')
        ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;
      `);

      await client.query(`
        INSERT INTO public.user_roles (user_id, role) VALUES
          ('11111111-1111-1111-1111-111111111111', 'ADMIN'),
          ('11111111-1111-1111-1111-111111111111', 'OFFICE'),
          ('11111111-1111-1111-1111-111111111111', 'FOREMAN'),
          ('11111111-1111-1111-1111-111111111111', 'CLIENT')
        ON CONFLICT (user_id, role) DO NOTHING;
      `);

      console.log('✅ Admin user: admin@voormanapp.demo / Demo123456!');
    } catch (e) {
      console.log('⚠️  Admin user creation:', e.message);
    }

    // Create mock data
    console.log('\n📦 Creating mock data...');

    try {
      await client.query(`
        INSERT INTO public.clients (id, name, email, kvk, billing_email) VALUES
        ('33333333-3333-3333-3333-333333333333', 'Demo Bouwbedrijf BV',
         'info@demobouw.nl', '12345678', 'martienstrik@hotmail.com')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Client created');
    } catch (e) {
      console.log('  ⚠️  Client:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.projects (id, name, client_id, is_active) VALUES
        ('44444444-4444-4444-4444-444444444444',
         'Stratenmakerij Project Amsterdam',
         '33333333-3333-3333-3333-333333333333', true)
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Project created');
    } catch (e) {
      console.log('  ⚠️  Project:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.locations (id, name, project_id, address) VALUES
        ('55555555-5555-5555-5555-555555555555', 'Amsterdam Centrum - Damstraat',
         '44444444-4444-4444-4444-444444444444', 'Damstraat 1, 1012 JM Amsterdam'),
        ('55555555-5555-5555-5555-555555555556', 'Amsterdam Zuid - Beethovenstraat',
         '44444444-4444-4444-4444-444444444444', 'Beethovenstraat 100, 1077 WM Amsterdam')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Locations created');
    } catch (e) {
      console.log('  ⚠️  Locations:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.functions (id, code, name, description) VALUES
        ('66666666-6666-6666-6666-666666666661', 'STRATENMAKER', 'Stratenmaker', 'Vakman straatwerk'),
        ('66666666-6666-6666-6666-666666666662', 'HULP', 'Hulp Stratenmaker', 'Assistent straatwerk'),
        ('66666666-6666-6666-6666-666666666663', 'VOORMAN', 'Voorman', 'Leidinggevende'),
        ('66666666-6666-6666-6666-666666666664', 'MACHINIST', 'Machinist', 'Machine operator')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Functions created');
    } catch (e) {
      console.log('  ⚠️  Functions:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.machines (id, name, unit) VALUES
        ('77777777-7777-7777-7777-777777777771', 'Graafmachine CAT 320', 'HOUR'),
        ('77777777-7777-7777-7777-777777777772', 'Dumper Wacker Neuson', 'HOUR'),
        ('77777777-7777-7777-7777-777777777773', 'Trilplaat Weber MT', 'DAY'),
        ('77777777-7777-7777-7777-777777777774', 'Betonmixer', 'DAY')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Machines created');
    } catch (e) {
      console.log('  ⚠️  Machines:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.staff (id, user_id, name, email, hourly_rate, zzp) VALUES
        ('88888888-8888-8888-8888-888888888881', '11111111-1111-1111-1111-111111111111',
         'Jan de Vries', 'jan.devries@demo.nl', 45.00, false),
        ('88888888-8888-8888-8888-888888888882', NULL,
         'Piet Bakker', 'piet.bakker@demo.nl', 38.00, false),
        ('88888888-8888-8888-8888-888888888883', NULL,
         'Klaas Jansen', 'klaas.jansen@demo.nl', 42.00, false),
        ('88888888-8888-8888-8888-888888888884', NULL,
         'Henk van Dijk (ZZP)', 'henk.vandijk@zzp.nl', 55.00, true)
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
      `);
      console.log('  ✓ Staff created');
    } catch (e) {
      console.log('  ⚠️  Staff:', e.message);
    }

    try {
      await client.query(`
        INSERT INTO public.rate_cards (function_id, machine_id, rate, scope, valid_from) VALUES
        ('66666666-6666-6666-6666-666666666661', NULL, 65.00, 'GLOBAL', '2024-01-01'),
        ('66666666-6666-6666-6666-666666666662', NULL, 48.00, 'GLOBAL', '2024-01-01'),
        ('66666666-6666-6666-6666-666666666663', NULL, 75.00, 'GLOBAL', '2024-01-01'),
        (NULL, '77777777-7777-7777-7777-777777777771', 85.00, 'GLOBAL', '2024-01-01'),
        (NULL, '77777777-7777-7777-7777-777777777772', 45.00, 'GLOBAL', '2024-01-01')
        ON CONFLICT DO NOTHING;
      `);
      console.log('  ✓ Rate cards created');
    } catch (e) {
      console.log('  ⚠️  Rate cards:', e.message);
    }

    console.log('\n' + '='.repeat(60));
    console.log('🎉 DEMO DATABASE READY!');
    console.log('='.repeat(60));
    console.log('\n📋 Login Credentials:');
    console.log('  Email: admin@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log('  Access: All portals (Foreman, Office, Client Portal)\n');
    console.log('  App URL: http://localhost:5173');
    console.log('  Studio URL: http://127.0.0.1:54323\n');
    console.log('  Verification Code: 1234');
    console.log('  Invoice Email: martienstrik@hotmail.com');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

setup();
