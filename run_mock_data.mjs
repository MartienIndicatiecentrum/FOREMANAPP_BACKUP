/**
 * Execute mock data SQL script via Supabase client
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

// Load .env and .env.local files
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  },
  db: {
    schema: 'public'
  }
});

async function executeMockData() {
  console.log('🚀 Inserting mock data via Supabase client...\n');

  try {
    // Instead of executing raw SQL, use Supabase client methods

    // 1. Insert Clients
    console.log('📋 Inserting clients...');
    const clients = [
      { id: '11111111-1111-1111-1111-111111111111', name: 'Gemeente Amsterdam', email: 'info@amsterdam.nl', address: 'Amstel 1, 1011 PN Amsterdam', kvk: '34366966', billing_email: 'facturen@amsterdam.nl', contact_phone: '020-5551000', is_active: true },
      { id: '22222222-2222-2222-2222-222222222222', name: 'Woningbouwvereniging De Alliantie', email: 'contact@de-alliantie.nl', address: 'Postbus 32, 1000 AA Amsterdam', kvk: '33292514', billing_email: 'administratie@de-alliantie.nl', contact_phone: '020-5552000', is_active: true },
      { id: '33333333-3333-3333-3333-333333333333', name: 'BAM Utiliteitsbouw', email: 'info@bam.nl', address: 'Runnenburg 9, 3981 AZ Bunnik', kvk: '56420358', billing_email: 'projecten@bam.nl', contact_phone: '030-6593939', is_active: true },
      { id: '44444444-4444-4444-4444-444444444444', name: 'Schiphol Group', email: 'aanbesteding@schiphol.nl', address: 'Evert van de Beekstraat 202, 1118 CP Schiphol', kvk: '14015849', billing_email: 'inkoop@schiphol.nl', contact_phone: '020-6014050', is_active: true },
      { id: '55555555-5555-5555-5555-555555555555', name: 'ProRail', email: 'projecten@prorail.nl', address: 'Moreelsepark 3, 3511 EP Utrecht', kvk: '30124356', billing_email: 'financien@prorail.nl', contact_phone: '030-2357000', is_active: true }
    ];

    const { error: clientError } = await supabase.from('clients').upsert(clients, { onConflict: 'id' });
    if (clientError) console.error('   ❌ Clients error:', clientError.message);
    else console.log('   ✅ Clients inserted');

    // 2. Insert Projects
    console.log('📋 Inserting projects...');
    const projects = [
      { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Renovatie Hoofdkantoor', client_id: '11111111-1111-1111-1111-111111111111', description: 'Renovatie van het gemeentehuis aan de Amstel', is_active: true },
      { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'Nieuwe Bibliotheek Zuid', client_id: '11111111-1111-1111-1111-111111111111', description: 'Nieuwbouw bibliotheek in Amsterdam Zuid', is_active: true },
      { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', name: 'Woningbouw IJburg', client_id: '22222222-2222-2222-2222-222222222222', description: 'Nieuwbouw 120 sociale huurwoningen', is_active: true },
      { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', name: 'Renovatie Complex Noord', client_id: '22222222-2222-2222-2222-222222222222', description: 'Groot onderhoud 80 woningen Amsterdam Noord', is_active: true },
      { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', name: 'Kantoorpand Utrecht CS', client_id: '33333333-3333-3333-3333-333333333333', description: 'Nieuwbouw kantoorgebouw naast Utrecht CS', is_active: true },
      { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', name: 'Terminal Uitbreiding', client_id: '44444444-4444-4444-4444-444444444444', description: 'Uitbreiding gate area Schiphol Plaza', is_active: true },
      { id: '10101010-1010-1010-1010-101010101010', name: 'Spoorvernieuwing A10', client_id: '55555555-5555-5555-5555-555555555555', description: 'Vernieuwing spoorinfrastructuur A10 corridor', is_active: true }
    ];

    const { error: projectError } = await supabase.from('projects').upsert(projects, { onConflict: 'id' });
    if (projectError) console.error('   ❌ Projects error:', projectError.message);
    else console.log('   ✅ Projects inserted');

    // 3. Insert Locations
    console.log('📋 Inserting locations...');
    const locations = [
      { id: 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', name: 'Hoofdgebouw', project_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', address: 'Amstel 1, 1011 PN Amsterdam', is_active: true },
      { id: 'a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2', name: 'Bijgebouw Oost', project_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', address: 'Amstel 3, 1011 PN Amsterdam', is_active: true },
      { id: 'b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1', name: 'Bouwterrein Bibliotheek', project_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', address: 'De Boelelaan 1105, 1081 HV Amsterdam', is_active: true },
      { id: 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', name: 'Bouwlocatie Blok A', project_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', address: 'IJburglaan 1, 1087 AA Amsterdam', is_active: true },
      { id: 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', name: 'Bouwlocatie Blok B', project_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', address: 'IJburglaan 50, 1087 AA Amsterdam', is_active: true },
      { id: 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', name: 'Complex Noord-West', project_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', address: 'Buikslotermeerplein 1, 1025 ET Amsterdam', is_active: true },
      { id: 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', name: 'Bouwplaats Stationsgebied', project_id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', address: 'Croeselaan 1, 3521 BJ Utrecht', is_active: true },
      { id: 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1', name: 'Gate Area Noord', project_id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', address: 'Vertrekpassage, 1118 AX Schiphol', is_active: true },
      { id: '01010101-0101-0101-0101-010101010101', name: 'Traject A10 Zuid', project_id: '10101010-1010-1010-1010-101010101010', address: 'A10 km 12-15, Amsterdam', is_active: true }
    ];

    const { error: locationError } = await supabase.from('locations').upsert(locations, { onConflict: 'id' });
    if (locationError) console.error('   ❌ Locations error:', locationError.message);
    else console.log('   ✅ Locations inserted');

    console.log('\n   ℹ️  Continuing with Functions, Machines, Staff, and Rate Cards...\n');

    // 4. Insert Functions
    console.log('📋 Inserting functions...');
    const functions = [
      { id: 'f0000001-0001-0001-0001-000000000001', code: 'TIMMERMAN', name: 'Timmerman', description: 'Timmerwerkzaamheden', is_active: true },
      { id: 'f0000002-0002-0002-0002-000000000002', code: 'METSELAAR', name: 'Metselaar', description: 'Metselwerkzaamheden', is_active: true },
      { id: 'f0000003-0003-0003-0003-000000000003', code: 'LOODGIETER', name: 'Loodgieter', description: 'Installatie en reparatie leidingen', is_active: true },
      { id: 'f0000004-0004-0004-0004-000000000004', code: 'ELECTRICIEN', name: 'Elektricien', description: 'Elektrische installaties', is_active: true },
      { id: 'f0000005-0005-0005-0005-000000000005', code: 'SCHILDER', name: 'Schilder', description: 'Schilder- en afwerkwerkzaamheden', is_active: true },
      { id: 'f0000006-0006-0006-0006-000000000006', code: 'STUKADOOR', name: 'Stukadoor', description: 'Pleister- en stucwerkzaamheden', is_active: true },
      { id: 'f0000007-0007-0007-0007-000000000007', code: 'VOEGER', name: 'Voeger', description: 'Voegwerkzaamheden', is_active: true },
      { id: 'f0000008-0008-0008-0008-000000000008', code: 'GRONDWERKER', name: 'Grondwerker', description: 'Grondwerk en funderingen', is_active: true },
      { id: 'f0000009-0009-0009-0009-000000000009', code: 'KRAANMACHINIST', name: 'Kraanmachinist', description: 'Bediening hijskranen', is_active: true },
      { id: 'f0000010-0010-0010-0010-000000000010', code: 'HULP', name: 'Bouwvakker/Hulp', description: 'Algemene bouwwerkzaamheden', is_active: true }
    ];

    const { error: functionError } = await supabase.from('functions').upsert(functions, { onConflict: 'id' });
    if (functionError) console.error('   ❌ Functions error:', functionError.message);
    else console.log('   ✅ Functions inserted');

    // 5. Insert Machines
    console.log('📋 Inserting machines...');
    const machines = [
      { id: 'a0000001-0001-0001-0001-000000000001', name: 'Torenkraan 40m', description: 'Torenkraan met 40 meter bereik', unit: 'HOUR', is_active: true },
      { id: 'a0000002-0002-0002-0002-000000000002', name: 'Mobiele Kraan 25 ton', description: 'Mobiele kraan 25 ton hijscapaciteit', unit: 'HOUR', is_active: true },
      { id: 'a0000003-0003-0003-0003-000000000003', name: 'Hoogwerker 18m', description: 'Schaarhoogwerker tot 18 meter', unit: 'DAY', is_active: true },
      { id: 'a0000004-0004-0004-0004-000000000004', name: 'Minigraver 3 ton', description: 'Minigraver 3 ton graafgewicht', unit: 'DAY', is_active: true },
      { id: 'a0000005-0005-0005-0005-000000000005', name: 'Dumper 1.5 ton', description: 'Rupsendumper 1.5 ton laadvermogen', unit: 'DAY', is_active: true },
      { id: 'a0000006-0006-0006-0006-000000000006', name: 'Betonmixer 300L', description: 'Betonmixer 300 liter', unit: 'DAY', is_active: true },
      { id: 'a0000007-0007-0007-0007-000000000007', name: 'Hei-installatie', description: 'Heistelling voor palen', unit: 'HOUR', is_active: true },
      { id: 'a0000008-0008-0008-0008-000000000008', name: 'Steiger Pakket', description: 'Complete steigerconstructie per dag', unit: 'DAY', is_active: true }
    ];

    const { error: machineError } = await supabase.from('machines').upsert(machines, { onConflict: 'id' });
    if (machineError) console.error('   ❌ Machines error:', machineError.message);
    else console.log('   ✅ Machines inserted');

    // 6. Insert Staff
    console.log('📋 Inserting staff...');
    const staff = [
      { id: 'b0000001-0001-0001-0001-000000000001', user_id: null, name: 'Jan Jansen', email: 'jan.jansen@voormanapp.nl', hourly_rate: 45.00, zzp: false, is_active: true },
      { id: 'b0000002-0002-0002-0002-000000000002', user_id: null, name: 'Piet Pietersen', email: 'piet.pietersen@voormanapp.nl', hourly_rate: 48.00, zzp: false, is_active: true },
      { id: 'b0000003-0003-0003-0003-000000000003', user_id: null, name: 'Klaas de Vries', email: 'klaas.devries@voormanapp.nl', hourly_rate: 42.00, zzp: false, is_active: true },
      { id: 'b0000004-0004-0004-0004-000000000004', user_id: null, name: 'Mohamed El Amrani', email: 'mohamed.elamrani@voormanapp.nl', hourly_rate: 50.00, zzp: false, is_active: true },
      { id: 'b0000005-0005-0005-0005-000000000005', user_id: null, name: 'Lisa van der Berg', email: 'lisa.vandeberg@voormanapp.nl', hourly_rate: 46.00, zzp: false, is_active: true },
      { id: 'b0000006-0006-0006-0006-000000000006', user_id: null, name: 'Ahmed Hassan', email: 'ahmed.hassan@zzp.nl', hourly_rate: 55.00, zzp: true, is_active: true },
      { id: 'b0000007-0007-0007-0007-000000000007', user_id: null, name: 'Sophie Bakker', email: 'sophie.bakker@zzp.nl', hourly_rate: 52.00, zzp: true, is_active: true },
      { id: 'b0000008-0008-0008-0008-000000000008', user_id: null, name: 'Marco Visser', email: 'marco.visser@voormanapp.nl', hourly_rate: 44.00, zzp: false, is_active: true },
      { id: 'b0000009-0009-0009-0009-000000000009', user_id: null, name: 'Anna de Jong', email: 'anna.dejong@voormanapp.nl', hourly_rate: 47.00, zzp: false, is_active: true },
      { id: 'b0000010-0010-0010-0010-000000000010', user_id: null, name: 'Tom Hendriks', email: 'tom.hendriks@voormanapp.nl', hourly_rate: 41.00, zzp: false, is_active: true }
    ];

    const { error: staffError } = await supabase.from('staff').upsert(staff, { onConflict: 'id' });
    if (staffError) console.error('   ❌ Staff error:', staffError.message);
    else console.log('   ✅ Staff inserted');

    // 7. Insert Rate Cards
    console.log('📋 Inserting rate cards...');
    const rateCards = [
      // Functions
      { id: 'c0000001-0001-0001-0001-000000000001', function_id: 'f0000001-0001-0001-0001-000000000001', machine_id: null, rate: 65.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000002-0002-0002-0002-000000000002', function_id: 'f0000002-0002-0002-0002-000000000002', machine_id: null, rate: 68.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000003-0003-0003-0003-000000000003', function_id: 'f0000003-0003-0003-0003-000000000003', machine_id: null, rate: 70.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000004-0004-0004-0004-000000000004', function_id: 'f0000004-0004-0004-0004-000000000004', machine_id: null, rate: 72.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000005-0005-0005-0005-000000000005', function_id: 'f0000005-0005-0005-0005-000000000005', machine_id: null, rate: 62.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000006-0006-0006-0006-000000000006', function_id: 'f0000006-0006-0006-0006-000000000006', machine_id: null, rate: 64.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000007-0007-0007-0007-000000000007', function_id: 'f0000007-0007-0007-0007-000000000007', machine_id: null, rate: 60.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000008-0008-0008-0008-000000000008', function_id: 'f0000008-0008-0008-0008-000000000008', machine_id: null, rate: 58.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000009-0009-0009-0009-000000000009', function_id: 'f0000009-0009-0009-0009-000000000009', machine_id: null, rate: 75.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000010-0010-0010-0010-000000000010', function_id: 'f0000010-0010-0010-0010-000000000010', machine_id: null, rate: 52.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      // Machines
      { id: 'c0000011-0011-0011-0011-000000000011', function_id: null, machine_id: 'a0000001-0001-0001-0001-000000000001', rate: 125.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000012-0012-0012-0012-000000000012', function_id: null, machine_id: 'a0000002-0002-0002-0002-000000000002', rate: 95.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000013-0013-0013-0013-000000000013', function_id: null, machine_id: 'a0000003-0003-0003-0003-000000000003', rate: 150.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000014-0014-0014-0014-000000000014', function_id: null, machine_id: 'a0000004-0004-0004-0004-000000000004', rate: 180.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000015-0015-0015-0015-000000000015', function_id: null, machine_id: 'a0000005-0005-0005-0005-000000000005', rate: 120.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000016-0016-0016-0016-000000000016', function_id: null, machine_id: 'a0000006-0006-0006-0006-000000000006', rate: 85.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000017-0017-0017-0017-000000000017', function_id: null, machine_id: 'a0000007-0007-0007-0007-000000000007', rate: 200.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true },
      { id: 'c0000018-0018-0018-0018-000000000018', function_id: null, machine_id: 'a0000008-0008-0008-0008-000000000008', rate: 75.00, scope: 'GLOBAL', client_id: null, project_id: null, valid_from: '2025-01-01', is_active: true }
    ];

    const { error: rateCardError } = await supabase.from('rate_cards').upsert(rateCards, { onConflict: 'id' });
    if (rateCardError) console.error('   ❌ Rate cards error:', rateCardError.message);
    else console.log('   ✅ Rate cards inserted');

    // Verify the data
    console.log('\n🔍 Verifying inserted data...\n');

    const tables = [
      { name: 'clients', label: 'Clients' },
      { name: 'projects', label: 'Projects' },
      { name: 'locations', label: 'Locations' },
      { name: 'functions', label: 'Functions' },
      { name: 'machines', label: 'Machines' },
      { name: 'staff', label: 'Staff' },
      { name: 'rate_cards', label: 'Rate Cards' }
    ];

    for (const table of tables) {
      const { count, error } = await supabase
        .from(table.name)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`   ${table.label}: ❌ Error - ${error.message}`);
      } else {
        console.log(`   ${table.label}: ${count} records`);
      }
    }

    console.log('\n✅ Mock data execution complete!');

  } catch (error) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  }
}

executeMockData();
