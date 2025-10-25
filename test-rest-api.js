import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testRestAPI() {
  try {
    // Step 1: Login to get access token
    console.log('🔐 Logging in...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@voormanapp.demo',
      password: 'Demo123456!'
    });

    if (authError) {
      console.error('❌ Login failed:', authError.message);
      return;
    }

    console.log('✅ Login successful');
    console.log('Access Token:', authData.session.access_token.substring(0, 50) + '...');

    // Step 2: Test direct fetch calls (what the frontend does)
    console.log('\n📍 Testing locations API...');
    const locationsRes = await fetch(`${SUPABASE_URL}/rest/v1/locations?select=id,name,project:projects(name,client:clients(name))&is_active=eq.true`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${authData.session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', locationsRes.status, locationsRes.statusText);
    const locationsData = await locationsRes.json();
    console.log('Data:', JSON.stringify(locationsData, null, 2));

    console.log('\n🔧 Testing functions API...');
    const functionsRes = await fetch(`${SUPABASE_URL}/rest/v1/functions?select=id,code,name`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${authData.session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', functionsRes.status, functionsRes.statusText);
    const functionsData = await functionsRes.json();
    console.log('Data:', JSON.stringify(functionsData, null, 2));

    console.log('\n🚜 Testing machines API...');
    const machinesRes = await fetch(`${SUPABASE_URL}/rest/v1/machines?select=id,name,unit&is_active=eq.true`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${authData.session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', machinesRes.status, machinesRes.statusText);
    const machinesData = await machinesRes.json();
    console.log('Data:', JSON.stringify(machinesData, null, 2));

    console.log('\n🏢 Testing projects API...');
    const projectsRes = await fetch(`${SUPABASE_URL}/rest/v1/projects?select=id,name,client:clients(name)&is_active=eq.true`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${authData.session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', projectsRes.status, projectsRes.statusText);
    const projectsData = await projectsRes.json();
    console.log('Data:', JSON.stringify(projectsData, null, 2));

    console.log('\n🏗️ Testing clients API...');
    const clientsRes = await fetch(`${SUPABASE_URL}/rest/v1/clients?select=id,name&is_active=eq.true`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${authData.session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', clientsRes.status, clientsRes.statusText);
    const clientsData = await clientsRes.json();
    console.log('Data:', JSON.stringify(clientsData, null, 2));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  }
}

testRestAPI();
