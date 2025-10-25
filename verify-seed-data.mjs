import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function verifyData() {
  try {
    console.log('🔐 Logging in as admin...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@voormanapp.demo',
      password: 'Demo123456!'
    });

    if (authError) throw authError;
    console.log('✅ Login successful\n');

    // Check all master data tables
    const tables = [
      { name: 'clients', expected: 3 },
      { name: 'projects', expected: 4 },
      { name: 'locations', expected: 4 },
      { name: 'functions', expected: 8 },
      { name: 'machines', expected: 5 },
      { name: 'staff', expected: 7 }
    ];

    console.log('📊 Verifying seed data:\n');
    let allGood = true;

    for (const table of tables) {
      const { data, error, count } = await supabase
        .from(table.name)
        .select('*', { count: 'exact' });

      if (error) {
        console.log(`❌ ${table.name}: Error - ${error.message}`);
        allGood = false;
      } else if (count !== table.expected) {
        console.log(`⚠️  ${table.name}: Expected ${table.expected}, got ${count}`);
        allGood = false;
      } else {
        console.log(`✅ ${table.name}: ${count} records`);
      }
    }

    // Test nested query for locations (which requires project and client data)
    console.log('\n📍 Testing nested location query...');
    const { data: locations, error: locError } = await supabase
      .from('locations')
      .select('id,name,project:projects(name,client:clients(name))')
      .eq('is_active', true);

    if (locError) {
      console.log('❌ Nested query failed:', locError.message);
      allGood = false;
    } else if (locations && locations.length > 0) {
      console.log(`✅ Nested query successful: ${locations.length} locations with project/client data`);
      console.log('   Example:', locations[0].name, '→', locations[0].project?.name, '→', locations[0].project?.client?.name);
    } else {
      console.log('⚠️  No locations returned');
      allGood = false;
    }

    console.log('\n' + '='.repeat(60));
    if (allGood) {
      console.log('🎉 All seed data verified successfully!');
      console.log('✅ Ready for E2E workflow testing');
      console.log('\n🔐 Login at http://localhost:8083');
      console.log('   Email: admin@voormanapp.demo');
      console.log('   Password: Demo123456!');
    } else {
      console.log('⚠️  Some data verification failed - check errors above');
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    process.exit(1);
  }
}

verifyData();
