const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function addClientsProjectsLocations() {
  console.log('🏗️ Adding clients, projects and locations...');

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

    // 4. Controleer resultaten
    console.log('\n📊 Checking inserted data...');
    
    const { data: clientsCount } = await supabase.from('clients').select('*', { count: 'exact', head: true });
    const { data: projectsCount } = await supabase.from('projects').select('*', { count: 'exact', head: true });
    const { data: locationsCount } = await supabase.from('locations').select('*', { count: 'exact', head: true });

    console.log(`✅ Summary:`);
    console.log(`   - Clients: ${clientsCount?.length || 0}`);
    console.log(`   - Projects: ${projectsCount?.length || 0}`);
    console.log(`   - Locations: ${locationsCount?.length || 0}`);

    console.log('\n🎉 Clients, projects and locations added successfully!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
addClientsProjectsLocations();
