import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function setup() {
  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Read and execute main migration
    const fs = await import('fs');
    const mainMigration = fs.readFileSync('./supabase/migrations/20251020200000_clean_voormanapp_migration.sql', 'utf8');
    
    console.log('📄 Executing main migration...');
    await client.query(mainMigration);
    console.log('✅ Main migration complete');

    // Disable RLS
    console.log('\n🔓 Disabling RLS policies...');
    const tables = [
      'public.profiles', 'public.user_roles', 'public.clients', 'public.staff',
      'public.functions', 'public.machines', 'public.projects', 'public.locations',
      'public.rate_cards', 'public.timesheets', 'public.timesheet_entries',
      'public.machine_usage', 'public.overtime_hours', 'public.weekly_statements',
      'public.work_orders', 'public.work_order_signatures'
    ];

    for (const table of tables) {
      try {
        await client.query(`ALTER TABLE ${table} DISABLE ROW LEVEL SECURITY;`);
        console.log(`  ✓ ${table}`);
      } catch (e) {
        console.log(`  ⚠️  ${table}: ${e.message}`);
      }
    }

    // Create users and data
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
      ) ON CONFLICT (id) DO NOTHING;
      
      INSERT INTO public.profiles (id, full_name, email)
      VALUES ('11111111-1111-1111-1111-111111111111', 'Admin Demo User', 'admin@voormanapp.demo')
      ON CONFLICT (id) DO NOTHING;
      
      INSERT INTO public.user_roles (user_id, role)
      VALUES
        ('11111111-1111-1111-1111-111111111111', 'ADMIN'),
        ('11111111-1111-1111-1111-111111111111', 'OFFICE'),
        ('11111111-1111-1111-1111-111111111111', 'FOREMAN'),
        ('11111111-1111-1111-1111-111111111111', 'CLIENT')
      ON CONFLICT DO NOTHING;
    `);
    console.log('✅ Admin user created: admin@voormanapp.demo / Demo123456!');

    console.log('\n📦 Creating mock data...');
    
    // Client
    await client.query(`
      INSERT INTO public.clients (id, name, email, kvk, billing_email)
      VALUES ('33333333-3333-3333-3333-333333333333', 'Demo Bouwbedrijf BV', 
              'info@demobouw.nl', '12345678', 'martienstrik@hotmail.com')
      ON CONFLICT (id) DO NOTHING;
    `);

    // Project
    await client.query(`
      INSERT INTO public.projects (id, name, client_id, is_active)
      VALUES ('44444444-4444-4444-4444-444444444444', 
              'Stratenmakerij Project Amsterdam',
              '33333333-3333-3333-3333-333333333333', true)
      ON CONFLICT (id) DO NOTHING;
    `);

    // Locations
    await client.query(`
      INSERT INTO public.locations (id, name, project_id, address) VALUES
      ('55555555-5555-5555-5555-555555555555', 'Amsterdam Centrum - Damstraat',
       '44444444-4444-4444-4444-444444444444', 'Damstraat 1, 1012 JM Amsterdam'),
      ('55555555-5555-5555-5555-555555555556', 'Amsterdam Zuid - Beethovenstraat',
       '44444444-4444-4444-4444-444444444444', 'Beethovenstraat 100, 1077 WM Amsterdam')
      ON CONFLICT (id) DO NOTHING;
    `);

    // Functions
    await client.query(`
      INSERT INTO public.functions (id, code, name, description) VALUES
      ('66666666-6666-6666-6666-666666666661', 'STRATENMAKER', 'Stratenmaker', 'Vakman straatwerk'),
      ('66666666-6666-6666-6666-666666666662', 'HULP', 'Hulp Stratenmaker', 'Assistent straatwerk'),
      ('66666666-6666-6666-6666-666666666663', 'VOORMAN', 'Voorman', 'Leidinggevende'),
      ('66666666-6666-6666-6666-666666666664', 'MACHINIST', 'Machinist', 'Machine operator')
      ON CONFLICT (id) DO NOTHING;
    `);

    // Machines
    await client.query(`
      INSERT INTO public.machines (id, name, unit) VALUES
      ('77777777-7777-7777-7777-777777777771', 'Graafmachine CAT 320', 'HOUR'),
      ('77777777-7777-7777-7777-777777777772', 'Dumper Wacker Neuson', 'HOUR'),
      ('77777777-7777-7777-7777-777777777773', 'Trilplaat Weber MT', 'DAY'),
      ('77777777-7777-7777-7777-777777777774', 'Betonmixer', 'DAY')
      ON CONFLICT (id) DO NOTHING;
    `);

    // Staff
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
      ON CONFLICT (id) DO NOTHING;
    `);

    // Rate cards
    await client.query(`
      INSERT INTO public.rate_cards (function_id, machine_id, rate, scope, valid_from) VALUES
      ('66666666-6666-6666-6666-666666666661', NULL, 65.00, 'GLOBAL', '2024-01-01'),
      ('66666666-6666-6666-6666-666666666662', NULL, 48.00, 'GLOBAL', '2024-01-01'),
      ('66666666-6666-6666-6666-666666666663', NULL, 75.00, 'GLOBAL', '2024-01-01'),
      (NULL, '77777777-7777-7777-7777-777777777771', 85.00, 'GLOBAL', '2024-01-01'),
      (NULL, '77777777-7777-7777-7777-777777777772', 45.00, 'GLOBAL', '2024-01-01')
      ON CONFLICT DO NOTHING;
    `);

    console.log('✅ Mock data created');

    console.log('\n' + '='.repeat(60));
    console.log('🎉 DATABASE SETUP COMPLETE!');
    console.log('='.repeat(60));
    console.log('\nLogin: admin@voormanapp.demo / Demo123456!');
    console.log('Access: All portals (Foreman, Office, Client)');
    console.log('Verification Code: 1234');
    console.log('Invoice Email: martienstrik@hotmail.com');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
  }
}

setup();
