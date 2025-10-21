const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDataWithServiceRole() {
  console.log('🔍 Checking data with service role key...\n');

  try {
    // Check clients
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('*');

    if (clientsError) {
      console.error('❌ Error fetching clients:', clientsError.message);
    } else {
      console.log(`✅ Clients (${clients.length}):`);
      clients.forEach(client => {
        console.log(`   - ${client.name} (${client.email})`);
      });
    }

    // Check projects
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('*');

    if (projectsError) {
      console.error('❌ Error fetching projects:', projectsError.message);
    } else {
      console.log(`\n✅ Projects (${projects.length}):`);
      projects.forEach(project => {
        console.log(`   - ${project.name} (${project.description})`);
      });
    }

    // Check locations
    const { data: locations, error: locationsError } = await supabase
      .from('locations')
      .select('*');

    if (locationsError) {
      console.error('❌ Error fetching locations:', locationsError.message);
    } else {
      console.log(`\n✅ Locations (${locations.length}):`);
      locations.forEach(location => {
        console.log(`   - ${location.name} (${location.address})`);
      });
    }

    console.log('\n🎉 Data check with service role completed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
checkDataWithServiceRole();
