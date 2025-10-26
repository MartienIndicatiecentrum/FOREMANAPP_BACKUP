import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkSchema() {
  console.log('🔍 Checking database schema for worker/employee tables...\n');

  try {
    // Check for common table names
    const tablesToCheck = [
      'employees',
      'workers',
      'team_members',
      'medewerkers',
      'timesheet_entries'
    ];

    for (const table of tablesToCheck) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);

      if (!error) {
        console.log(`✅ Found table: ${table}`);
        if (data && data.length > 0) {
          console.log('   Sample columns:', Object.keys(data[0]).join(', '));
        }
      }
    }

    // Check timesheet_entries structure
    console.log('\n📋 Checking timesheet_entries structure...');
    const { data: entries, error: entriesError } = await supabase
      .from('timesheet_entries')
      .select('*')
      .limit(3);

    if (!entriesError && entries && entries.length > 0) {
      console.log('   Columns:', Object.keys(entries[0]).join(', '));
      console.log('\n   Sample data:');
      entries.forEach(entry => {
        console.log(`   - ${JSON.stringify(entry)}`);
      });
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

checkSchema();
