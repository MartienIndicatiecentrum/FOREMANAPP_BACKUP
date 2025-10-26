import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function updateJanKats() {
  console.log('🔄 Updating Jan Kats to Voorman (senior)...\n');

  try {
    // Find Jan Kats
    const { data: janKats, error: findError } = await supabase
      .from('staff')
      .select('*')
      .eq('name', 'Jan Kats')
      .eq('is_active', true)
      .single();

    if (findError || !janKats) {
      console.error('❌ Jan Kats not found:', findError?.message);
      return;
    }

    console.log('📋 Current details:');
    console.log(`   Name: ${janKats.name}`);
    console.log(`   Functie: ${janKats.functie}`);
    console.log(`   Tarief: €${janKats.hourly_rate}/uur\n`);

    // Update to Voorman
    const { error: updateError } = await supabase
      .from('staff')
      .update({
        functie: 'Voorman',
        hourly_rate: 100.00
      })
      .eq('id', janKats.id);

    if (updateError) {
      console.error('❌ Update failed:', updateError.message);
      return;
    }

    console.log('✅ Updated successfully!\n');

    // Show final overview
    console.log('='.repeat(80));
    console.log('\n👥 UPDATED STAFF OVERVIEW:\n');

    const { data: allStaff } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true)
      .order('hourly_rate', { ascending: false });

    if (allStaff) {
      allStaff.forEach((staff, index) => {
        const zzpBadge = staff.zzp ? ' 🏢 ZZP' : '';
        const seniorBadge = staff.hourly_rate >= 100 ? ' 👔 SENIOR' : '';
        console.log(`${index + 1}. ${staff.name || staff.full_name}${zzpBadge}${seniorBadge}`);
        console.log(`   Functie: ${staff.functie || 'Niet ingesteld'}`);
        console.log(`   Tarief: €${(staff.hourly_rate || 0).toFixed(2)}/uur`);
        if (staff.zzp_company_name) {
          console.log(`   Bedrijf: ${staff.zzp_company_name}`);
        }
        console.log('');
      });
    }

    console.log('='.repeat(80));
    console.log('\n✅ Jan Kats is now Voorman with €100/uur (senior tarief)!\n');

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

updateJanKats();
