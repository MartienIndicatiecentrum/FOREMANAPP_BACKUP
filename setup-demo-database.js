import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_KEY = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

console.log('🚀 Starting Demo Database Setup...');
console.log('📍 Supabase URL:', SUPABASE_URL);

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function executeSQLFile(filename) {
  console.log(`\n📄 Executing ${filename}...`);
  const filepath = path.join(__dirname, 'supabase', 'migrations', filename);

  if (!fs.existsSync(filepath)) {
    console.log(`⚠️  File not found: ${filepath}`);
    return false;
  }

  const sql = fs.readFileSync(filepath, 'utf8');

  try {
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql }).single();

    if (error) {
      console.error(`❌ Error executing ${filename}:`, error.message);
      return false;
    }

    console.log(`✅ ${filename} executed successfully`);
    return true;
  } catch (err) {
    console.error(`❌ Exception executing ${filename}:`, err.message);
    return false;
  }
}

async function disableRLS() {
  console.log('\n🔓 Disabling RLS policies for testing...');

  const tables = [
    'public.profiles',
    'public.user_roles',
    'public.clients',
    'public.staff',
    'public.functions',
    'public.machines',
    'public.projects',
    'public.locations',
    'public.rate_cards',
    'public.timesheets',
    'public.timesheet_entries',
    'public.machine_usage',
    'public.overtime_hours',
    'public.weekly_statements',
    'public.work_orders',
    'public.work_order_signatures',
    'public.client_portal_users',
    'public.client_access',
    'public.user_client_access'
  ];

  for (const table of tables) {
    try {
      await supabase.rpc('exec_sql', {
        sql_query: `ALTER TABLE IF EXISTS ${table} DISABLE ROW LEVEL SECURITY;`
      });
      console.log(`  ✓ Disabled RLS for ${table}`);
    } catch (err) {
      console.log(`  ⚠️  Could not disable RLS for ${table}: ${err.message}`);
    }
  }
}

async function createAdminUser() {
  console.log('\n👤 Creating admin user...');

  const adminEmail = 'admin@voormanapp.demo';
  const adminPassword = 'Demo123456!';
  const adminId = '11111111-1111-1111-1111-111111111111';

  try {
    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: 'Admin Demo User'
      }
    });

    if (authError && !authError.message.includes('already')) {
      console.error('❌ Error creating admin auth user:', authError.message);
      return false;
    }

    const userId = authData?.user?.id || adminId;

    // Create profile
    await supabase.from('profiles').upsert({
      id: userId,
      full_name: 'Admin Demo User',
      email: adminEmail
    });

    // Create roles (ADMIN, OFFICE, FOREMAN, CLIENT)
    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'];
    for (const role of roles) {
      await supabase.from('user_roles').upsert({
        user_id: userId,
        role: role
      });
    }

    console.log(`✅ Admin user created: ${adminEmail} / ${adminPassword}`);
    console.log(`   User ID: ${userId}`);
    console.log(`   Roles: ${roles.join(', ')}`);

    return userId;
  } catch (err) {
    console.error('❌ Error creating admin user:', err.message);
    return false;
  }
}

async function createClientUser() {
  console.log('\n👤 Creating client user...');

  const clientEmail = 'client@voormanapp.demo';
  const clientPassword = 'Demo123456!';

  try {
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: clientEmail,
      password: clientPassword,
      email_confirm: true,
      user_metadata: {
        full_name: 'Demo Client User'
      }
    });

    if (authError && !authError.message.includes('already')) {
      console.error('❌ Error creating client auth user:', authError.message);
      return false;
    }

    const userId = authData?.user?.id;

    // Create profile
    await supabase.from('profiles').upsert({
      id: userId,
      full_name: 'Demo Client User',
      email: clientEmail
    });

    // Create CLIENT role
    await supabase.from('user_roles').upsert({
      user_id: userId,
      role: 'CLIENT'
    });

    console.log(`✅ Client user created: ${clientEmail} / ${clientPassword}`);
    console.log(`   User ID: ${userId}`);

    return userId;
  } catch (err) {
    console.error('❌ Error creating client user:', err.message);
    return false;
  }
}

async function createMockData() {
  console.log('\n📦 Creating mock data...');

  try {
    // Create client
    const { data: client } = await supabase.from('clients').insert({
      name: 'Demo Bouwbedrijf BV',
      email: 'info@demobouw.nl',
      kvk: '12345678',
      billing_email: 'martienstrik@hotmail.com'
    }).select().single();

    console.log('  ✓ Client created:', client?.name);

    // Create project
    const { data: project } = await supabase.from('projects').insert({
      name: 'Stratenmakerij Project Amsterdam',
      client_id: client.id,
      is_active: true
    }).select().single();

    console.log('  ✓ Project created:', project?.name);

    // Create locations
    const { data: locations } = await supabase.from('locations').insert([
      {
        name: 'Amsterdam Centrum - Damstraat',
        project_id: project.id,
        address: 'Damstraat 1, 1012 JM Amsterdam'
      },
      {
        name: 'Amsterdam Zuid - Beethovenstraat',
        project_id: project.id,
        address: 'Beethovenstraat 100, 1077 WM Amsterdam'
      }
    ]).select();

    console.log(`  ✓ ${locations.length} locations created`);

    // Create functions
    const { data: functions } = await supabase.from('functions').insert([
      { code: 'STRATENMAKER', name: 'Stratenmaker', description: 'Vakman straatwerk' },
      { code: 'HULP', name: 'Hulp Stratenmaker', description: 'Assistent straatwerk' },
      { code: 'VOORMAN', name: 'Voorman', description: 'Leidinggevende op locatie' },
      { code: 'MACHINIST', name: 'Machinist', description: 'Machine operator' }
    ]).select();

    console.log(`  ✓ ${functions.length} functions created`);

    // Create machines
    const { data: machines } = await supabase.from('machines').insert([
      { name: 'Graafmachine CAT 320', unit: 'HOUR' },
      { name: 'Dumper Wacker Neuson', unit: 'HOUR' },
      { name: 'Trilplaat Weber MT', unit: 'DAY' },
      { name: 'Betonmixer', unit: 'DAY' }
    ]).select();

    console.log(`  ✓ ${machines.length} machines created`);

    // Create staff members
    const { data: staff } = await supabase.from('staff').insert([
      {
        name: 'Jan de Vries',
        email: 'jan.devries@voormanapp.demo',
        hourly_rate: 45.00,
        zzp: false
      },
      {
        name: 'Piet Bakker',
        email: 'piet.bakker@voormanapp.demo',
        hourly_rate: 38.00,
        zzp: false
      },
      {
        name: 'Klaas Jansen',
        email: 'klaas.jansen@voormanapp.demo',
        hourly_rate: 42.00,
        zzp: false
      },
      {
        name: 'Henk van Dijk (ZZP)',
        email: 'henk.vandijk@zzp.nl',
        hourly_rate: 55.00,
        zzp: true,
        zzp_company_name: 'Van Dijk Stratenwerk',
        zzp_kvk: '87654321',
        zzp_btw: 'NL123456789B01'
      }
    ]).select();

    console.log(`  ✓ ${staff.length} staff members created`);

    // Create rate cards
    const { data: rateCards } = await supabase.from('rate_cards').insert([
      {
        function_id: functions[0].id,
        rate: 65.00,
        scope: 'GLOBAL',
        valid_from: '2024-01-01'
      },
      {
        function_id: functions[1].id,
        rate: 48.00,
        scope: 'GLOBAL',
        valid_from: '2024-01-01'
      },
      {
        function_id: functions[2].id,
        rate: 75.00,
        scope: 'GLOBAL',
        valid_from: '2024-01-01'
      },
      {
        machine_id: machines[0].id,
        rate: 85.00,
        scope: 'GLOBAL',
        valid_from: '2024-01-01'
      },
      {
        machine_id: machines[1].id,
        rate: 45.00,
        scope: 'GLOBAL',
        valid_from: '2024-01-01'
      }
    ]).select();

    console.log(`  ✓ ${rateCards.length} rate cards created`);

    console.log('\n✅ All mock data created successfully!');

    return {
      client,
      project,
      locations,
      functions,
      machines,
      staff,
      rateCards
    };
  } catch (err) {
    console.error('❌ Error creating mock data:', err.message);
    return false;
  }
}

async function main() {
  try {
    // Step 1: Apply main migration
    console.log('\n=== STEP 1: Apply Database Schema ===');
    await executeSQLFile('20251020200000_clean_voormanapp_migration.sql');

    // Step 2: Disable RLS
    console.log('\n=== STEP 2: Disable RLS Policies ===');
    await disableRLS();

    // Step 3: Create users
    console.log('\n=== STEP 3: Create Users ===');
    const adminUserId = await createAdminUser();
    const clientUserId = await createClientUser();

    // Step 4: Create mock data
    console.log('\n=== STEP 4: Create Mock Data ===');
    const mockData = await createMockData();

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('🎉 DEMO DATABASE SETUP COMPLETE!');
    console.log('='.repeat(60));
    console.log('\n📋 Login Credentials:\n');
    console.log('Admin User (All Portals):');
    console.log('  Email: admin@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log('  Access: Foreman, Office, Client Portal\n');
    console.log('Client User (Client Portal):');
    console.log('  Email: client@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log('  Access: Client Portal only\n');
    console.log('Verification Code for Work Orders: 1234\n');
    console.log('Invoice Email: martienstrik@hotmail.com\n');
    console.log('='.repeat(60));

  } catch (err) {
    console.error('\n❌ Setup failed:', err.message);
    process.exit(1);
  }
}

main();
