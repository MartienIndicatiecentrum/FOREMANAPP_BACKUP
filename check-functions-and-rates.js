import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkFunctionsAndRates() {
  console.log('🔍 Checking functions and current rates...\n');

  try {
    // Check for functions table
    const { data: functions, error: funcError } = await supabase
      .from('functions')
      .select('*')
      .order('name');

    if (!funcError && functions) {
      console.log('📋 AVAILABLE FUNCTIONS:\n');
      functions.forEach((func, index) => {
        console.log(`${index + 1}. ${func.name || func.description}`);
        console.log(`   ID: ${func.id}`);
        console.log(`   Rate: €${func.hourly_rate || 'not set'}/uur`);
        console.log('');
      });
    }

    // Check active staff
    console.log('='.repeat(80));
    console.log('\n👥 ACTIVE STAFF:\n');

    const { data: activeStaff, error: staffError } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (!staffError && activeStaff) {
      activeStaff.forEach((staff, index) => {
        const zzpBadge = staff.zzp ? ' 🏢 ZZP' : '';
        console.log(`${index + 1}. ${staff.name || staff.full_name}${zzpBadge}`);
        console.log(`   Email: ${staff.email}`);
        console.log(`   Functie: ${staff.functie || 'Niet ingesteld'}`);
        console.log(`   Tarief: €${staff.hourly_rate || 0}/uur`);
        console.log(`   ZZP bedrijf: ${staff.zzp_company_name || 'N/A'}`);
        console.log('');
      });
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

checkFunctionsAndRates();
