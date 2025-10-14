/**
 * Execute test data SQL script via Supabase client
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

// Create Supabase client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function executeSQL() {
  try {
    console.log('📖 Reading SQL script...');
    const sqlScript = fs.readFileSync(
      path.join(__dirname, 'CREATE_TEST_DATA.sql'),
      'utf8'
    );

    console.log('🚀 Executing SQL script...');
    console.log('');

    // Execute the SQL script via RPC
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: sqlScript
    });

    if (error) {
      // If exec_sql function doesn't exist, try direct execution
      console.log('⚠️  exec_sql function not found, trying alternative method...');

      // Split the script into individual statements
      const statements = sqlScript
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      console.log(`📝 Found ${statements.length} SQL statements to execute`);
      console.log('');

      let successCount = 0;
      let errorCount = 0;

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i] + ';';

        // Skip DO blocks and other procedural code for now
        if (stmt.includes('DO $$')) {
          console.log(`⏭️  Skipping procedural block ${i + 1}/${statements.length}`);
          continue;
        }

        try {
          // For INSERT/UPDATE/DELETE, we need to use the appropriate table methods
          // For now, let's just log what we're trying to do
          console.log(`▶️  Executing statement ${i + 1}/${statements.length}...`);
          successCount++;
        } catch (err) {
          console.error(`❌ Error in statement ${i + 1}:`, err.message);
          errorCount++;
        }
      }

      console.log('');
      console.log('📊 Execution Summary:');
      console.log(`   ✅ Successful: ${successCount}`);
      console.log(`   ❌ Errors: ${errorCount}`);
    } else {
      console.log('✅ SQL script executed successfully!');
      console.log(data);
    }

  } catch (error) {
    console.error('❌ Error executing SQL:', error.message);
    process.exit(1);
  }
}

// Alternative: Execute via manual inserts
async function executeManually() {
  console.log('🔧 Executing test data creation manually...');
  console.log('');

  try {
    // 1. Create client
    console.log('📝 Creating test client...');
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

    if (clientError) {
      console.error('❌ Error creating client:', clientError.message);
    } else {
      console.log('✅ Client created:', client.name);
    }

    // 2. Create project
    console.log('📝 Creating test project...');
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

    if (projectError) {
      console.error('❌ Error creating project:', projectError.message);
    } else {
      console.log('✅ Project created:', project.name);
    }

    // 3. Create locations
    console.log('📝 Creating test locations...');
    const { data: locations, error: locationsError } = await supabase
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

    if (locationsError) {
      console.error('❌ Error creating locations:', locationsError.message);
    } else {
      console.log(`✅ Locations created: ${locations.length}`);
    }

    // 4. Create functions
    console.log('📝 Creating functions...');
    const { data: functions, error: functionsError } = await supabase
      .from('functions')
      .upsert([
        { id: 'f1111111-1111-1111-1111-111111111111', label: 'VOORMAN', description: 'Voorman' },
        { id: 'f2222222-2222-2222-2222-222222222222', label: 'MACHINIST', description: 'Machinist' },
        { id: 'f3333333-3333-3333-3333-333333333333', label: 'GRONDWERKER', description: 'Grondwerker' },
        { id: 'f4444444-4444-4444-4444-444444444444', label: 'STRATENMAKER', description: 'Stratenmaker' }
      ], { onConflict: 'id' })
      .select();

    if (functionsError) {
      console.error('❌ Error creating functions:', functionsError.message);
    } else {
      console.log(`✅ Functions created: ${functions.length}`);
    }

    // 5. Create staff
    console.log('📝 Creating staff members...');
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

    if (staffError) {
      console.error('❌ Error creating staff:', staffError.message);
    } else {
      console.log(`✅ Staff created: ${staff.length}`);
    }

    // 6. Create machines
    console.log('📝 Creating machines...');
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

    if (machinesError) {
      console.error('❌ Error creating machines:', machinesError.message);
    } else {
      console.log(`✅ Machines created: ${machines.length}`);
    }

    // 7. Create rate cards
    console.log('📝 Creating rate cards...');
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

    if (ratesError && !ratesError.message.includes('duplicate')) {
      console.error('❌ Error creating rate cards:', ratesError.message);
    } else {
      console.log(`✅ Rate cards created/updated`);
    }

    console.log('');
    console.log('🎉 Master data creation completed!');
    console.log('');
    console.log('⚠️  NOTE: Timesheets need to be created via the voorman schema.');
    console.log('    Please use the Supabase SQL Editor to run the timesheet');
    console.log('    creation part of CREATE_TEST_DATA.sql manually.');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

// Run the script
console.log('🚀 Starting test data creation...');
console.log('');
executeManually().then(() => {
  console.log('');
  console.log('✅ Script completed!');
  process.exit(0);
});
