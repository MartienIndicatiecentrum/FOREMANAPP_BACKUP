// Test data loading in TimesheetForm
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testDataLoading() {
  console.log('🔍 Testing Data Loading for TimesheetForm\n');

  try {
    // Test 1: Staff Query
    console.log('👥 Testing Staff Query...');
    const staffRes = await supabase
      .from('staff')
      .select('id, name, is_active, zzp')
      .eq('is_active', true)
      .order('name');

    console.log(`✅ Staff: ${staffRes.data?.length || 0} records`);
    if (staffRes.error) {
      console.log(`❌ Staff Error: ${staffRes.error.message}`);
    }

    // Test 2: Locations Query
    console.log('\n📍 Testing Locations Query...');
    const locationsRes = await fetch(`${supabaseUrl}/rest/v1/locations?select=id,name,project:projects(name,client:clients(name))`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (locationsRes.ok) {
      const locations = await locationsRes.json();
      console.log(`✅ Locations: ${locations.length} records`);
    } else {
      console.log(`❌ Locations Error: ${locationsRes.status}`);
    }

    // Test 3: Functions Query
    console.log('\n🔧 Testing Functions Query...');
    const functionsRes = await fetch(`${supabaseUrl}/rest/v1/functions?select=id,code,name`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (functionsRes.ok) {
      const functions = await functionsRes.json();
      console.log(`✅ Functions: ${functions.length} records`);
    } else {
      console.log(`❌ Functions Error: ${functionsRes.status}`);
    }

    // Test 4: Machines Query
    console.log('\n🚜 Testing Machines Query...');
    const machinesRes = await fetch(`${supabaseUrl}/rest/v1/machines?select=id,name,unit`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (machinesRes.ok) {
      const machines = await machinesRes.json();
      console.log(`✅ Machines: ${machines.length} records`);
    } else {
      console.log(`❌ Machines Error: ${machinesRes.status}`);
    }

    // Test 5: Projects Query
    console.log('\n🏗️ Testing Projects Query...');
    const projectsRes = await fetch(`${supabaseUrl}/rest/v1/projects?select=id,name,client:clients(name)`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (projectsRes.ok) {
      const projects = await projectsRes.json();
      console.log(`✅ Projects: ${projects.length} records`);
    } else {
      console.log(`❌ Projects Error: ${projectsRes.status}`);
    }

    // Test 6: Clients Query
    console.log('\n🏢 Testing Clients Query...');
    const clientsRes = await fetch(`${supabaseUrl}/rest/v1/clients?select=id,name`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (clientsRes.ok) {
      const clients = await clientsRes.json();
      console.log(`✅ Clients: ${clients.length} records`);
    } else {
      console.log(`❌ Clients Error: ${clientsRes.status}`);
    }

    console.log('\n🎉 Data Loading Test Complete!');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testDataLoading().catch(console.error);
