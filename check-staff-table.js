import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkStaffTable() {
  console.log('👷 Checking staff/medewerkers table...\n');

  try {
    // Try different table names
    const tableNames = ['staff', 'medewerkers', 'kantoor.staff', 'kantoor.medewerkers'];

    for (const tableName of tableNames) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*');

        if (!error && data) {
          console.log(`✅ Found table: ${tableName}\n`);
          console.log(`📊 Total records: ${data.length}\n`);

          if (data.length > 0) {
            console.log('Columns:', Object.keys(data[0]).join(', '));
            console.log('\n👥 All staff members:\n');
            data.forEach((staff, index) => {
              console.log(`${index + 1}. ${staff.name || staff.full_name || JSON.stringify(staff)}`);
            });
          }

          return;
        }
      } catch (err) {
        // Continue to next table name
      }
    }

    console.log('❌ Could not find staff table\n');

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

checkStaffTable();
