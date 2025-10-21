const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met anon key (simuleert OFFICE gebruiker)
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testOfficeDataAccess() {
  console.log('🏢 Testing OFFICE data access...\n');

  try {
    // Test 1: Staff data (should work)
    console.log('👥 Testing Staff access...');
    const { data: staff, error: staffError } = await supabase
      .from('staff')
      .select('*')
      .limit(5);

    if (staffError) {
      console.error('❌ Staff error:', staffError.message);
    } else {
      console.log(`✅ Staff: ${staff.length} records accessible`);
      staff.forEach(person => {
        console.log(`   - ${person.name || 'No name'} (${person.email})`);
      });
    }

    // Test 2: Functions data (should work)
    console.log('\n🔧 Testing Functions access...');
    const { data: functions, error: functionsError } = await supabase
      .from('functions')
      .select('*')
      .limit(5);

    if (functionsError) {
      console.error('❌ Functions error:', functionsError.message);
    } else {
      console.log(`✅ Functions: ${functions.length} records accessible`);
      functions.forEach(func => {
        console.log(`   - ${func.name} (${func.code})`);
      });
    }

    // Test 3: Machines data (should work)
    console.log('\n🚜 Testing Machines access...');
    const { data: machines, error: machinesError } = await supabase
      .from('machines')
      .select('*')
      .limit(5);

    if (machinesError) {
      console.error('❌ Machines error:', machinesError.message);
    } else {
      console.log(`✅ Machines: ${machines.length} records accessible`);
      machines.forEach(machine => {
        console.log(`   - ${machine.name} (${machine.unit})`);
      });
    }

    // Test 4: Clients data (might be blocked by RLS)
    console.log('\n🏢 Testing Clients access...');
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('*')
      .limit(5);

    if (clientsError) {
      console.error('❌ Clients error:', clientsError.message);
    } else {
      console.log(`✅ Clients: ${clients.length} records accessible`);
      clients.forEach(client => {
        console.log(`   - ${client.name} (${client.email})`);
      });
    }

    // Test 5: Projects data (might be blocked by RLS)
    console.log('\n🏗️ Testing Projects access...');
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('*')
      .limit(5);

    if (projectsError) {
      console.error('❌ Projects error:', projectsError.message);
    } else {
      console.log(`✅ Projects: ${projects.length} records accessible`);
      projects.forEach(project => {
        console.log(`   - ${project.name} (${project.description})`);
      });
    }

    // Test 6: Locations data (might be blocked by RLS)
    console.log('\n📍 Testing Locations access...');
    const { data: locations, error: locationsError } = await supabase
      .from('locations')
      .select('*')
      .limit(5);

    if (locationsError) {
      console.error('❌ Locations error:', locationsError.message);
    } else {
      console.log(`✅ Locations: ${locations.length} records accessible`);
      locations.forEach(location => {
        console.log(`   - ${location.name} (${location.address})`);
      });
    }

    // Test 7: Rate cards data (might not exist)
    console.log('\n💰 Testing Rate Cards access...');
    const { data: rateCards, error: rateCardsError } = await supabase
      .from('rate_cards')
      .select('*')
      .limit(5);

    if (rateCardsError) {
      console.error('❌ Rate Cards error:', rateCardsError.message);
    } else {
      console.log(`✅ Rate Cards: ${rateCards.length} records accessible`);
      rateCards.forEach(rate => {
        console.log(`   - ${rate.name} (€${rate.hourly_rate})`);
      });
    }

    console.log('\n🎉 OFFICE data access test completed!');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
testOfficeDataAccess();
