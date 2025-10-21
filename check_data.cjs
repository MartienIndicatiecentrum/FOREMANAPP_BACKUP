const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  console.log('🔍 Checking database data...\n');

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

    // Check functions
    const { data: functions, error: functionsError } = await supabase
      .from('functions')
      .select('*');

    if (functionsError) {
      console.error('❌ Error fetching functions:', functionsError.message);
    } else {
      console.log(`\n✅ Functions (${functions.length}):`);
      functions.forEach(func => {
        console.log(`   - ${func.name} (${func.code})`);
      });
    }

    // Check machines
    const { data: machines, error: machinesError } = await supabase
      .from('machines')
      .select('*');

    if (machinesError) {
      console.error('❌ Error fetching machines:', machinesError.message);
    } else {
      console.log(`\n✅ Machines (${machines.length}):`);
      machines.forEach(machine => {
        console.log(`   - ${machine.name} (${machine.unit})`);
      });
    }

    // Check staff
    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .select('*');

    if (staffError) {
      console.error('❌ Error fetching staff:', staffError.message);
    } else {
      console.log(`\n✅ Staff (${staff.length}):`);
      staff.forEach(person => {
        console.log(`   - ${person.name} (${person.email}) - €${person.hourly_rate}/hour`);
      });
    }

    console.log('\n🎉 Data check completed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
checkData();
