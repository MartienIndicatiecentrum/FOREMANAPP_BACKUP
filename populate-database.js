import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function populate() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Create admin user
    console.log('\n👤 Creating admin user...');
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

      INSERT INTO public.profiles (id, email, full_name)
      VALUES ('11111111-1111-1111-1111-111111111111', 'admin@voormanapp.demo', 'Admin Demo User')
      ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;

      INSERT INTO public.user_roles (user_id, role) VALUES
        ('11111111-1111-1111-1111-111111111111', 'ADMIN'),
        ('11111111-1111-1111-1111-111111111111', 'OFFICE'),
        ('11111111-1111-1111-1111-111111111111', 'FOREMAN'),
        ('11111111-1111-1111-1111-111111111111', 'CLIENT')
      ON CONFLICT (user_id, role) DO NOTHING;
    `);
    console.log('✅ Admin user: admin@voormanapp.demo / Demo123456!');

    // Create client user
    console.log('\n👤 Creating client user...');
    await client.query(`
      INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222',
        'authenticated', 'authenticated', 'client@voormanapp.demo',
        crypt('Demo123456!', gen_salt('bf')), NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Demo Client User"}'::jsonb,
        NOW(), NOW(), '', ''
      ) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

      INSERT INTO public.profiles (id, email, full_name)
      VALUES ('22222222-2222-2222-2222-222222222222', 'client@voormanapp.demo', 'Demo Client User')
      ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;

      INSERT INTO public.user_roles (user_id, role)
      VALUES ('22222222-2222-2222-2222-222222222222', 'CLIENT')
      ON CONFLICT (user_id, role) DO NOTHING;
    `);
    console.log('✅ Client user: client@voormanapp.demo / Demo123456!');

    // Create client company
    console.log('\n📦 Creating mock data...');
    await client.query(`
      INSERT INTO public.clients (id, name, email, address, kvk, billing_email, contact_phone, is_active)
      VALUES (
        '33333333-3333-3333-3333-333333333333',
        'Demo Bouwbedrijf BV',
        'info@demobouw.nl',
        'Bouwstraat 123, 1234 AB Amsterdam',
        '12345678',
        'martienstrik@hotmail.com',
        '+31 20 123 4567',
        true
      ) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, billing_email = EXCLUDED.billing_email;
    `);
    console.log('  ✓ Client company created');

    // Create client portal user record
    await client.query(`
      INSERT INTO public.client_portal_users (id, email, full_name, company_name, is_active)
      VALUES (
        '22222222-2222-2222-2222-222222222222',
        'client@voormanapp.demo',
        'Demo Client User',
        'Demo Bouwbedrijf BV',
        true
      ) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
    `);
    console.log('  ✓ Client portal user record created');

    // Link client user to client company
    await client.query(`
      INSERT INTO public.client_access (id, client_id, user_id, access_level)
      VALUES (
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        '33333333-3333-3333-3333-333333333333',
        '22222222-2222-2222-2222-222222222222',
        'ADMIN'
      ) ON CONFLICT (id) DO UPDATE SET access_level = EXCLUDED.access_level;

      INSERT INTO public.user_client_access (id, user_id, client_id, can_approve, can_reject, can_view_history)
      VALUES (
        'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        '22222222-2222-2222-2222-222222222222',
        '33333333-3333-3333-3333-333333333333',
        true, true, true
      ) ON CONFLICT (id) DO UPDATE SET can_approve = EXCLUDED.can_approve;
    `);
    console.log('  ✓ Client user linked to company');

    // Create project
    await client.query(`
      INSERT INTO public.projects (id, name, client_id, description, is_active)
      VALUES (
        '44444444-4444-4444-4444-444444444444',
        'Stratenmakerij Project Amsterdam',
        '33333333-3333-3333-3333-333333333333',
        'Reconstructie straatwerk Amsterdam centrum en zuid',
        true
      ) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
    console.log('  ✓ Project created');

    // Create locations
    await client.query(`
      INSERT INTO public.locations (id, name, project_id, address, is_active) VALUES
      (
        '55555555-5555-5555-5555-555555555555',
        'Amsterdam Centrum - Damstraat',
        '44444444-4444-4444-4444-444444444444',
        'Damstraat 1, 1012 JM Amsterdam',
        true
      ),
      (
        '55555555-5555-5555-5555-555555555556',
        'Amsterdam Zuid - Beethovenstraat',
        '44444444-4444-4444-4444-444444444444',
        'Beethovenstraat 100, 1077 WM Amsterdam',
        true
      )
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
    console.log('  ✓ 2 locations created');

    // Create functions (job roles)
    await client.query(`
      INSERT INTO public.functions (id, code, name, description, is_active) VALUES
      ('66666666-6666-6666-6666-666666666661', 'STRATENMAKER', 'Stratenmaker', 'Vakman straatwerk', true),
      ('66666666-6666-6666-6666-666666666662', 'HULP', 'Hulp Stratenmaker', 'Assistent straatwerk', true),
      ('66666666-6666-6666-6666-666666666663', 'VOORMAN', 'Voorman', 'Leidinggevende op locatie', true),
      ('66666666-6666-6666-6666-666666666664', 'MACHINIST', 'Machinist', 'Machine operator', true)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
    console.log('  ✓ 4 job functions created');

    // Create machines
    await client.query(`
      INSERT INTO public.machines (id, name, description, unit, is_active) VALUES
      ('77777777-7777-7777-7777-777777777771', 'Graafmachine CAT 320', 'Hydraulische graafmachine 20 ton', 'HOUR', true),
      ('77777777-7777-7777-7777-777777777772', 'Dumper Wacker Neuson', 'Rupsdumper 3 ton', 'HOUR', true),
      ('77777777-7777-7777-7777-777777777773', 'Trilplaat Weber MT', 'Trilplaat diesel 100kg', 'DAY', true),
      ('77777777-7777-7777-7777-777777777774', 'Betonmixer', 'Betonmixer 180 liter', 'DAY', true)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
    console.log('  ✓ 4 machines created');

    // Create staff members
    await client.query(`
      INSERT INTO public.staff (id, user_id, name, email, hourly_rate, zzp, is_active) VALUES
      (
        '88888888-8888-8888-8888-888888888881',
        '11111111-1111-1111-1111-111111111111',
        'Jan de Vries',
        'jan.devries@demo.nl',
        45.00,
        false,
        true
      ),
      (
        '88888888-8888-8888-8888-888888888882',
        NULL,
        'Piet Bakker',
        'piet.bakker@demo.nl',
        38.00,
        false,
        true
      ),
      (
        '88888888-8888-8888-8888-888888888883',
        NULL,
        'Klaas Jansen',
        'klaas.jansen@demo.nl',
        42.00,
        false,
        true
      ),
      (
        '88888888-8888-8888-8888-888888888884',
        NULL,
        'Henk van Dijk (ZZP)',
        'henk.vandijk@zzp.nl',
        55.00,
        true,
        true
      )
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
    console.log('  ✓ 4 staff members created');

    // Note: ZZP company details would be stored if those columns exist in schema

    // Create rate cards
    await client.query(`
      INSERT INTO public.rate_cards (function_id, machine_id, rate, scope, client_id, project_id, valid_from, valid_until) VALUES
      -- Function rates
      ('66666666-6666-6666-6666-666666666661', NULL, 65.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      ('66666666-6666-6666-6666-666666666662', NULL, 48.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      ('66666666-6666-6666-6666-666666666663', NULL, 75.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      ('66666666-6666-6666-6666-666666666664', NULL, 65.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      -- Machine rates
      (NULL, '77777777-7777-7777-7777-777777777771', 85.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      (NULL, '77777777-7777-7777-7777-777777777772', 45.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      (NULL, '77777777-7777-7777-7777-777777777773', 120.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL),
      (NULL, '77777777-7777-7777-7777-777777777774', 95.00, 'GLOBAL', NULL, NULL, '2024-01-01', NULL);
    `);
    console.log('  ✓ 8 rate cards created');

    console.log('\n' + '='.repeat(60));
    console.log('🎉 DATABASE FULLY POPULATED!');
    console.log('='.repeat(60));
    console.log('\n📋 Login Credentials:\n');
    console.log('Admin User (All Portals):');
    console.log('  Email: admin@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log('  Access: Foreman, Office, Client Portal\n');
    console.log('Client User (Client Portal Only):');
    console.log('  Email: client@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log('  Access: Client Portal only\n');
    console.log('Demo Client Company:');
    console.log('  Name: Demo Bouwbedrijf BV');
    console.log('  Invoice Email: martienstrik@hotmail.com\n');
    console.log('Work Order Settings:');
    console.log('  Verification Code: 1234\n');
    console.log('Application URLs:');
    console.log('  Frontend: http://localhost:5173');
    console.log('  Supabase Studio: http://127.0.0.1:54323');
    console.log('='.repeat(60));

    // Summary stats
    const stats = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM public.clients) as clients,
        (SELECT COUNT(*) FROM public.projects) as projects,
        (SELECT COUNT(*) FROM public.locations) as locations,
        (SELECT COUNT(*) FROM public.staff) as staff,
        (SELECT COUNT(*) FROM public.functions) as functions,
        (SELECT COUNT(*) FROM public.machines) as machines,
        (SELECT COUNT(*) FROM public.rate_cards) as rate_cards;
    `);

    console.log('\n📊 Database Summary:');
    console.log(`  Clients: ${stats.rows[0].clients}`);
    console.log(`  Projects: ${stats.rows[0].projects}`);
    console.log(`  Locations: ${stats.rows[0].locations}`);
    console.log(`  Staff: ${stats.rows[0].staff}`);
    console.log(`  Functions: ${stats.rows[0].functions}`);
    console.log(`  Machines: ${stats.rows[0].machines}`);
    console.log(`  Rate Cards: ${stats.rows[0].rate_cards}`);
    console.log('\n✅ Ready for E2E workflow testing!');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
  }
}

populate();
