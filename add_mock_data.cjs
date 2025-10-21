const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie - gebruik service role key om RLS te omzeilen
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function addMockData() {
  console.log('🚀 Starting mock data insertion...');

  try {
    // 1. Voeg klanten toe
    console.log('📋 Adding clients...');
    const clients = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Gemeente Amsterdam',
        email: 'info@amsterdam.nl',
        address: 'Amstel 1, 1011 PN Amsterdam',
        kvk: '34366966',
        billing_email: 'facturen@amsterdam.nl',
        contact_phone: '020-5551000',
        is_active: true
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        name: 'Woningbouwvereniging De Alliantie',
        email: 'contact@de-alliantie.nl',
        address: 'Postbus 32, 1000 AA Amsterdam',
        kvk: '33292514',
        billing_email: 'administratie@de-alliantie.nl',
        contact_phone: '020-5552000',
        is_active: true
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        name: 'BAM Utiliteitsbouw',
        email: 'info@bam.nl',
        address: 'Runnenburg 9, 3981 AZ Bunnik',
        kvk: '56420358',
        billing_email: 'projecten@bam.nl',
        contact_phone: '030-6593939',
        is_active: true
      }
    ];

    const { data: clientsData, error: clientsError } = await supabase
      .from('clients')
      .upsert(clients, { onConflict: 'id' });

    if (clientsError) {
      console.error('❌ Error adding clients:', clientsError);
    } else {
      console.log('✅ Clients added successfully');
    }

    // 2. Voeg projecten toe
    console.log('🏗️ Adding projects...');
    const projects = [
      {
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        name: 'Renovatie Hoofdkantoor',
        client_id: '11111111-1111-1111-1111-111111111111',
        description: 'Renovatie van het gemeentehuis aan de Amstel',
        is_active: true
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        name: 'Nieuwe Bibliotheek Zuid',
        client_id: '11111111-1111-1111-1111-111111111111',
        description: 'Nieuwbouw bibliotheek in Amsterdam Zuid',
        is_active: true
      },
      {
        id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        name: 'Woningbouw IJburg',
        client_id: '22222222-2222-2222-2222-222222222222',
        description: 'Nieuwbouw 120 sociale huurwoningen',
        is_active: true
      }
    ];

    const { data: projectsData, error: projectsError } = await supabase
      .from('projects')
      .upsert(projects, { onConflict: 'id' });

    if (projectsError) {
      console.error('❌ Error adding projects:', projectsError);
    } else {
      console.log('✅ Projects added successfully');
    }

    // 3. Voeg locaties toe
    console.log('📍 Adding locations...');
    const locations = [
      {
        id: 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1',
        name: 'Hoofdgebouw',
        project_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        address: 'Amstel 1, 1011 PN Amsterdam',
        is_active: true
      },
      {
        id: 'b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1',
        name: 'Bouwterrein Bibliotheek',
        project_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        address: 'De Boelelaan 1105, 1081 HV Amsterdam',
        is_active: true
      },
      {
        id: 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1',
        name: 'Bouwlocatie Blok A',
        project_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        address: 'IJburglaan 1, 1087 AA Amsterdam',
        is_active: true
      }
    ];

    const { data: locationsData, error: locationsError } = await supabase
      .from('locations')
      .upsert(locations, { onConflict: 'id' });

    if (locationsError) {
      console.error('❌ Error adding locations:', locationsError);
    } else {
      console.log('✅ Locations added successfully');
    }

    // 4. Voeg functies toe
    console.log('👷 Adding functions...');
    const functions = [
      { id: 'f0000001-0001-0001-0001-000000000001', code: 'TIMMERMAN', name: 'Timmerman', description: 'Timmerwerkzaamheden', is_active: true },
      { id: 'f0000002-0002-0002-0002-000000000002', code: 'METSELAAR', name: 'Metselaar', description: 'Metselwerkzaamheden', is_active: true },
      { id: 'f0000003-0003-0003-0003-000000000003', code: 'LOODGIETER', name: 'Loodgieter', description: 'Installatie en reparatie leidingen', is_active: true },
      { id: 'f0000004-0004-0004-0004-000000000004', code: 'ELECTRICIEN', name: 'Elektricien', description: 'Elektrische installaties', is_active: true },
      { id: 'f0000005-0005-0005-0005-000000000005', code: 'SCHILDER', name: 'Schilder', description: 'Schilder- en afwerkwerkzaamheden', is_active: true }
    ];

    const { data: functionsData, error: functionsError } = await supabase
      .from('functions')
      .upsert(functions, { onConflict: 'id' });

    if (functionsError) {
      console.error('❌ Error adding functions:', functionsError);
    } else {
      console.log('✅ Functions added successfully');
    }

    // 5. Voeg machines toe
    console.log('🚜 Adding machines...');
    const machines = [
      { id: '11111111-1111-1111-1111-111111111111', name: 'Torenkraan 40m', description: 'Torenkraan met 40 meter bereik', unit: 'HOUR', is_active: true },
      { id: '22222222-2222-2222-2222-222222222222', name: 'Mobiele Kraan 25 ton', description: 'Mobiele kraan 25 ton hijscapaciteit', unit: 'HOUR', is_active: true },
      { id: '33333333-3333-3333-3333-333333333333', name: 'Hoogwerker 18m', description: 'Schaarhoogwerker tot 18 meter', unit: 'DAY', is_active: true },
      { id: '44444444-4444-4444-4444-444444444444', name: 'Minigraver 3 ton', description: 'Minigraver 3 ton graafgewicht', unit: 'DAY', is_active: true }
    ];

    const { data: machinesData, error: machinesError } = await supabase
      .from('machines')
      .upsert(machines, { onConflict: 'id' });

    if (machinesError) {
      console.error('❌ Error adding machines:', machinesError);
    } else {
      console.log('✅ Machines added successfully');
    }

    // 6. Voeg personeel toe
    console.log('👥 Adding staff...');
    const staff = [
      { id: '11111111-1111-1111-1111-111111111111', user_id: null, name: 'Jan Jansen', email: 'jan.jansen@voormanapp.nl', hourly_rate: 45.00, zzp: false, is_active: true },
      { id: '22222222-2222-2222-2222-222222222222', user_id: null, name: 'Piet Pietersen', email: 'piet.pietersen@voormanapp.nl', hourly_rate: 48.00, zzp: false, is_active: true },
      { id: '33333333-3333-3333-3333-333333333333', user_id: null, name: 'Klaas de Vries', email: 'klaas.devries@voormanapp.nl', hourly_rate: 42.00, zzp: false, is_active: true },
      { id: '44444444-4444-4444-4444-444444444444', user_id: null, name: 'Mohamed El Amrani', email: 'mohamed.elamrani@voormanapp.nl', hourly_rate: 50.00, zzp: false, is_active: true },
      { id: '55555555-5555-5555-5555-555555555555', user_id: null, name: 'Lisa van der Berg', email: 'lisa.vandeberg@voormanapp.nl', hourly_rate: 46.00, zzp: false, is_active: true }
    ];

    const { data: staffData, error: staffError } = await supabase
      .from('staff')
      .upsert(staff, { onConflict: 'id' });

    if (staffError) {
      console.error('❌ Error adding staff:', staffError);
    } else {
      console.log('✅ Staff added successfully');
    }

    // 7. Controleer resultaten
    console.log('\n📊 Checking inserted data...');
    
    const { data: clientsCount } = await supabase.from('clients').select('*', { count: 'exact', head: true });
    const { data: projectsCount } = await supabase.from('projects').select('*', { count: 'exact', head: true });
    const { data: locationsCount } = await supabase.from('locations').select('*', { count: 'exact', head: true });
    const { data: functionsCount } = await supabase.from('functions').select('*', { count: 'exact', head: true });
    const { data: machinesCount } = await supabase.from('machines').select('*', { count: 'exact', head: true });
    const { data: staffCount } = await supabase.from('staff').select('*', { count: 'exact', head: true });

    console.log(`✅ Summary:`);
    console.log(`   - Clients: ${clientsCount?.length || 0}`);
    console.log(`   - Projects: ${projectsCount?.length || 0}`);
    console.log(`   - Locations: ${locationsCount?.length || 0}`);
    console.log(`   - Functions: ${functionsCount?.length || 0}`);
    console.log(`   - Machines: ${machinesCount?.length || 0}`);
    console.log(`   - Staff: ${staffCount?.length || 0}`);

    console.log('\n🎉 Mock data insertion completed successfully!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
addMockData();
