/**
 * Execute test data creation via Supabase client
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

// ES module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env file manually
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  const env = {};

  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        env[key.trim()] = valueParts.join('=').trim();
      }
    }
  });

  return env;
}

const env = loadEnv();
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseServiceKey = env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

console.log('🔗 Connecting to Supabase...');
console.log(`   URL: ${supabaseUrl}`);
console.log('');

// Create Supabase client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createTestData() {
  console.log('🚀 Creating test data...');
  console.log('');

  try {
    // 1. Create client
    console.log('📝 1/9 Creating test client...');
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .upsert({
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Demo Klant BV',
        contact_person: 'Piet Jansen',
        phone: '+31612345678',
        email: 'piet@demoklant.nl',
        active: true
      }, { onConflict: 'id' })
      .select()
      .single();

    if (clientError) throw new Error(`Client error: ${clientError.message}`);
    console.log('   ✅ Client created:', client.name);

    // 2. Create project
    console.log('📝 2/9 Creating test project...');
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .upsert({
        id: '22222222-2222-2222-2222-222222222222',
        client_id: '11111111-1111-1111-1111-111111111111',
        name: 'Stadsbrug Renovatie',
        description: 'Renovatie van de stadsbrug in het centrum',
        start_date: '2025-10-01',
        active: true
      }, { onConflict: 'id' })
      .select()
      .single();

    if (projectError) throw new Error(`Project error: ${projectError.message}`);
    console.log('   ✅ Project created:', project.name);

    // 3. Create locations
    console.log('📝 3/9 Creating test locations...');
    const { data: locations, error: locationsError} = await supabase
      .from('locations')
      .upsert([
        {
          id: '33333333-3333-3333-3333-333333333331',
          project_id: '22222222-2222-2222-2222-222222222222',
          name: 'Locatie Noord',
          address: 'Noordstraat 123, Amsterdam',
          active: true
        },
        {
          id: '33333333-3333-3333-3333-333333333332',
          project_id: '22222222-2222-2222-2222-222222222222',
          name: 'Locatie Zuid',
          address: 'Zuidplein 456, Amsterdam',
          active: true
        }
      ], { onConflict: 'id' })
      .select();

    if (locationsError) throw new Error(`Locations error: ${locationsError.message}`);
    console.log(`   ✅ Locations created: ${locations.length}`);

    // 4. Create functions
    console.log('📝 4/9 Creating functions...');
    const { data: functions, error: functionsError } = await supabase
      .from('functions')
      .upsert([
        { id: 'f1111111-1111-1111-1111-111111111111', label: 'VOORMAN', description: 'Voorman' },
        { id: 'f2222222-2222-2222-2222-222222222222', label: 'MACHINIST', description: 'Machinist' },
        { id: 'f3333333-3333-3333-3333-333333333333', label: 'GRONDWERKER', description: 'Grondwerker' },
        { id: 'f4444444-4444-4444-4444-444444444444', label: 'STRATENMAKER', description: 'Stratenmaker' }
      ], { onConflict: 'id' })
      .select();

    if (functionsError) throw new Error(`Functions error: ${functionsError.message}`);
    console.log(`   ✅ Functions created: ${functions.length}`);

    // 5. Create staff
    console.log('📝 5/9 Creating staff members...');
    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .upsert([
        {
          id: 's1111111-1111-1111-1111-111111111111',
          full_name: 'Jan de Vries',
          phone: '+31612345671',
          email: 'jan@example.nl',
          functie: 'VOORMAN',
          is_zzp: false,
          active: true
        },
        {
          id: 's2222222-2222-2222-2222-222222222222',
          full_name: 'Kees Bakker',
          phone: '+31612345672',
          email: 'kees@example.nl',
          functie: 'MACHINIST',
          is_zzp: false,
          active: true
        },
        {
          id: 's3333333-3333-3333-3333-333333333333',
          full_name: 'Piet Smit',
          phone: '+31612345673',
          email: 'piet@example.nl',
          functie: 'GRONDWERKER',
          is_zzp: false,
          active: true
        },
        {
          id: 's4444444-4444-4444-4444-444444444444',
          full_name: 'Henk de Jong',
          phone: '+31612345674',
          email: 'henk@example.nl',
          functie: 'STRATENMAKER',
          is_zzp: false,
          active: true
        },
        {
          id: 's5555555-5555-5555-5555-555555555555',
          full_name: 'Dirk Peters (ZZP)',
          phone: '+31612345675',
          email: 'dirk@zzp.nl',
          functie: 'MACHINIST',
          is_zzp: true,
          active: true
        }
      ], { onConflict: 'id' })
      .select();

    if (staffError) throw new Error(`Staff error: ${staffError.message}`);
    console.log(`   ✅ Staff created: ${staff.length}`);

    // 6. Create machines
    console.log('📝 6/9 Creating machines...');
    const { data: machines, error: machinesError } = await supabase
      .from('machines')
      .upsert([
        {
          id: 'm1111111-1111-1111-1111-111111111111',
          name: 'Graafmachine CAT 320',
          type: 'Graafmachine',
          license_plate: 'AB-123-CD',
          active: true
        },
        {
          id: 'm2222222-2222-2222-2222-222222222222',
          name: 'Dumper Volvo A25',
          type: 'Dumper',
          license_plate: 'EF-456-GH',
          active: true
        },
        {
          id: 'm3333333-3333-3333-3333-333333333333',
          name: 'Compactor Bomag',
          type: 'Wals',
          license_plate: 'IJ-789-KL',
          active: true
        }
      ], { onConflict: 'id' })
      .select();

    if (machinesError) throw new Error(`Machines error: ${machinesError.message}`);
    console.log(`   ✅ Machines created: ${machines.length}`);

    // 7. Create rate cards
    console.log('📝 7/9 Creating rate cards...');

    // Delete existing rate cards to avoid duplicates
    await supabase.from('rate_cards').delete().in('function_id', [
      'f1111111-1111-1111-1111-111111111111',
      'f2222222-2222-2222-2222-222222222222',
      'f3333333-3333-3333-3333-333333333333',
      'f4444444-4444-4444-4444-444444444444'
    ]);

    await supabase.from('rate_cards').delete().in('machine_id', [
      'm1111111-1111-1111-1111-111111111111',
      'm2222222-2222-2222-2222-222222222222',
      'm3333333-3333-3333-3333-333333333333'
    ]);

    const { data: rates, error: ratesError } = await supabase
      .from('rate_cards')
      .insert([
        // Function rates
        { function_id: 'f1111111-1111-1111-1111-111111111111', scope: 'GLOBAL', rate_hour: 75.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        { function_id: 'f2222222-2222-2222-2222-222222222222', scope: 'GLOBAL', rate_hour: 65.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        { function_id: 'f3333333-3333-3333-3333-333333333333', scope: 'GLOBAL', rate_hour: 50.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        { function_id: 'f4444444-4444-4444-4444-444444444444', scope: 'GLOBAL', rate_hour: 55.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        // Machine rates
        { machine_id: 'm1111111-1111-1111-1111-111111111111', scope: 'GLOBAL', rate_hour: 120.00, rate_day: 800.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        { machine_id: 'm2222222-2222-2222-2222-222222222222', scope: 'GLOBAL', rate_hour: 90.00, rate_day: 600.00, valid_from: '2025-01-01', valid_to: '2025-12-31' },
        { machine_id: 'm3333333-3333-3333-3333-333333333333', scope: 'GLOBAL', rate_hour: 80.00, rate_day: 550.00, valid_from: '2025-01-01', valid_to: '2025-12-31' }
      ])
      .select();

    if (ratesError) throw new Error(`Rate cards error: ${ratesError.message}`);
    console.log(`   ✅ Rate cards created: ${rates.length}`);

    // 8. Get foreman user
    console.log('📝 8/9 Finding foreman user...');
    const { data: foremanUser, error: foremanError } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'FOREMAN')
      .limit(1)
      .single();

    let foremanId;
    if (foremanError || !foremanUser) {
      // Try to get any user
      const { data: anyUser } = await supabase.auth.admin.listUsers();
      if (anyUser && anyUser.users && anyUser.users.length > 0) {
        foremanId = anyUser.users[0].id;
        console.log(`   ⚠️  No FOREMAN role found, using first user: ${foremanId}`);
      } else {
        console.log('   ⚠️  No users found! Please create timesheets manually in the app.');
        foremanId = null;
      }
    } else {
      foremanId = foremanUser.user_id;
      console.log(`   ✅ Using foreman: ${foremanId}`);
    }

    // 9. Create timesheets (if we have a foreman)
    if (foremanId) {
      console.log('📝 9/9 Creating test timesheets for week 42...');

      // Delete existing timesheets for this week
      await supabase
        .from('timesheets')
        .delete()
        .gte('date', '2025-10-13')
        .lte('date', '2025-10-19');

      // Monday
      const { data: ts1, error: ts1Error } = await supabase
        .from('timesheets')
        .insert({
          id: 't1111111-1111-1111-1111-111111111111',
          foreman_id: foremanId,
          location_id: '33333333-3333-3333-3333-333333333331',
          date: '2025-10-13',
          status: 'LOCKED',
          notes: 'Maandag - Locatie Noord'
        })
        .select()
        .single();

      if (ts1Error) throw new Error(`Timesheet 1 error: ${ts1Error.message}`);

      // Add entries for Monday
      await supabase.from('timesheet_entries').insert([
        { timesheet_id: ts1.id, staff_id: 's1111111-1111-1111-1111-111111111111', function_id: 'f1111111-1111-1111-1111-111111111111', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts1.id, staff_id: 's2222222-2222-2222-2222-222222222222', function_id: 'f2222222-2222-2222-2222-222222222222', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts1.id, staff_id: 's3333333-3333-3333-3333-333333333333', function_id: 'f3333333-3333-3333-3333-333333333333', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts1.id, staff_id: 's4444444-4444-4444-4444-444444444444', function_id: 'f4444444-4444-4444-4444-444444444444', hours_decimal: 8.0, break_minutes: 30 }
      ]);

      // Add machine usage for Monday
      await supabase.from('machine_usage').insert([
        { timesheet_id: ts1.id, machine_id: 'm1111111-1111-1111-1111-111111111111', staff_id: 's2222222-2222-2222-2222-222222222222', qty_hours: 8.0 },
        { timesheet_id: ts1.id, machine_id: 'm2222222-2222-2222-2222-222222222222', qty_days: 1.0 }
      ]);

      // Tuesday
      const { data: ts2, error: ts2Error } = await supabase
        .from('timesheets')
        .insert({
          id: 't2222222-2222-2222-2222-222222222222',
          foreman_id: foremanId,
          location_id: '33333333-3333-3333-3333-333333333332',
          date: '2025-10-14',
          status: 'LOCKED',
          notes: 'Dinsdag - Locatie Zuid'
        })
        .select()
        .single();

      if (ts2Error) throw new Error(`Timesheet 2 error: ${ts2Error.message}`);

      await supabase.from('timesheet_entries').insert([
        { timesheet_id: ts2.id, staff_id: 's1111111-1111-1111-1111-111111111111', function_id: 'f1111111-1111-1111-1111-111111111111', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts2.id, staff_id: 's2222222-2222-2222-2222-222222222222', function_id: 'f2222222-2222-2222-2222-222222222222', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts2.id, staff_id: 's5555555-5555-5555-5555-555555555555', function_id: 'f2222222-2222-2222-2222-222222222222', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts2.id, staff_id: 's3333333-3333-3333-3333-333333333333', function_id: 'f3333333-3333-3333-3333-333333333333', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts2.id, staff_id: 's4444444-4444-4444-4444-444444444444', function_id: 'f4444444-4444-4444-4444-444444444444', hours_decimal: 8.0, break_minutes: 30 }
      ]);

      await supabase.from('machine_usage').insert([
        { timesheet_id: ts2.id, machine_id: 'm1111111-1111-1111-1111-111111111111', staff_id: 's2222222-2222-2222-2222-222222222222', qty_hours: 8.0 },
        { timesheet_id: ts2.id, machine_id: 'm2222222-2222-2222-2222-222222222222', staff_id: 's5555555-5555-5555-5555-555555555555', qty_hours: 8.0 },
        { timesheet_id: ts2.id, machine_id: 'm3333333-3333-3333-3333-333333333333', qty_days: 1.0 }
      ]);

      // Wednesday
      const { data: ts3, error: ts3Error } = await supabase
        .from('timesheets')
        .insert({
          id: 't3333333-3333-3333-3333-333333333333',
          foreman_id: foremanId,
          location_id: '33333333-3333-3333-3333-333333333331',
          date: '2025-10-15',
          status: 'LOCKED',
          notes: 'Woensdag - Locatie Noord'
        })
        .select()
        .single();

      if (ts3Error) throw new Error(`Timesheet 3 error: ${ts3Error.message}`);

      await supabase.from('timesheet_entries').insert([
        { timesheet_id: ts3.id, staff_id: 's1111111-1111-1111-1111-111111111111', function_id: 'f1111111-1111-1111-1111-111111111111', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts3.id, staff_id: 's2222222-2222-2222-2222-222222222222', function_id: 'f2222222-2222-2222-2222-222222222222', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts3.id, staff_id: 's3333333-3333-3333-3333-333333333333', function_id: 'f3333333-3333-3333-3333-333333333333', hours_decimal: 8.0, break_minutes: 30 },
        { timesheet_id: ts3.id, staff_id: 's4444444-4444-4444-4444-444444444444', function_id: 'f4444444-4444-4444-4444-444444444444', hours_decimal: 8.0, break_minutes: 30 }
      ]);

      await supabase.from('machine_usage').insert([
        { timesheet_id: ts3.id, machine_id: 'm1111111-1111-1111-1111-111111111111', staff_id: 's2222222-2222-2222-2222-222222222222', qty_hours: 8.0 },
        { timesheet_id: ts3.id, machine_id: 'm3333333-3333-3333-3333-333333333333', qty_days: 1.0 }
      ]);

      console.log('   ✅ Created 3 LOCKED timesheets for week 42');
    } else {
      console.log('   ⏭️  Skipping timesheet creation (no foreman user found)');
    }

    console.log('');
    console.log('🎉 SUCCESS! Test data created successfully!');
    console.log('');
    console.log('📋 Summary:');
    console.log('   ✅ 1 Client (Demo Klant BV)');
    console.log('   ✅ 1 Project (Stadsbrug Renovatie)');
    console.log('   ✅ 2 Locations (Noord & Zuid)');
    console.log('   ✅ 4 Functions');
    console.log('   ✅ 5 Staff members');
    console.log('   ✅ 3 Machines');
    console.log('   ✅ 7 Rate cards');
    if (foremanId) {
      console.log('   ✅ 3 Timesheets (LOCKED) for week 42');
      console.log('   ✅ 13 Timesheet entries');
      console.log('   ✅ 7 Machine usage records');
    }
    console.log('');
    console.log('🎯 Next steps:');
    console.log('   1. Go to Office portal → Afrekenstaten tab');
    console.log('   2. Select: Demo Klant BV - Stadsbrug Renovatie');
    console.log('   3. Select: Year 2025, Week 42');
    console.log('   4. Click "Afrekenstaat Aanmaken"');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('❌ ERROR:', error.message);
    console.error('');
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run the script
createTestData().then(() => {
  console.log('✅ Script completed successfully!');
  process.exit(0);
}).catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});
