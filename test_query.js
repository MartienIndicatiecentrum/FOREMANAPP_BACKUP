// Test the actual query that TimesheetList uses
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwNzk1MjcsImV4cCI6MjA3NTY1NTUyN30.oJOCAN426sHfoE7JJXpyIHuJ2Aw0keHX1z6UpqiKLeM';

// Create client with ANON key
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testQuery() {
  console.log('🔍 Testing TimesheetList query with ANON key...\n');

  // First, try to sign in as the user
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'mediummartien1@gmail.com',
    password: 'PASSWORD_HERE' // We'll need the actual password
  });

  if (authError) {
    console.error('❌ Auth error:', authError.message);
    console.log('\n⚠️  Cannot test with user auth. Testing without auth...\n');
  } else {
    console.log('✅ Logged in as:', authData.user.email);
    console.log('   User ID:', authData.user.id.substring(0, 8) + '...\n');
  }

  // Try to get staff_id
  const correctStaffId = 'e4ad039f-3440-4745-853b-06e95e686f1d';

  // Test the query
  const { data, error, status, statusText } = await supabase
    .from('timesheets')
    .select(`
      id,
      date,
      status,
      notes,
      location:locations(
        name,
        project:projects(
          name,
          client:clients(name)
        )
      ),
      timesheet_entries(
        staff:staff(full_name),
        function:functions(label),
        hours_decimal
      ),
      machine_usage(
        machine:machines(name),
        qty_hours,
        qty_days
      )
    `)
    .eq('foreman_id', correctStaffId)
    .order('date', { ascending: false })
    .limit(20);

  console.log('📊 Query Results:');
  console.log('   Status:', status, statusText);

  if (error) {
    console.error('   ❌ Error:', error);
    console.error('   Details:', JSON.stringify(error, null, 2));
  } else {
    console.log('   ✅ Success!');
    console.log(`   Found ${data?.length || 0} timesheets`);

    if (data && data.length > 0) {
      data.forEach((ts, i) => {
        console.log(`\n   ${i + 1}. ${ts.date} | ${ts.status}`);
        console.log(`      Entries: ${ts.timesheet_entries?.length || 0}`);
        console.log(`      Machines: ${ts.machine_usage?.length || 0}`);
      });
    }
  }
}

testQuery().catch(console.error);
