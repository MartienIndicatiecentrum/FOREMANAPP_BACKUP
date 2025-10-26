import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const ACTIVE_STAFF = ['Ahmed Hassan', 'Anna de Jong', 'Jan Kats'];

async function deactivateStaff() {
  console.log('🔄 Deactivating staff members...\n');
  console.log('✅ Keeping active: Ahmed Hassan, Anna de Jong, Jan Kats\n');

  try {
    // Step 1: Get all staff
    console.log('📋 Step 1: Fetching all staff...');
    const { data: allStaff, error: fetchError } = await supabase
      .from('staff')
      .select('*');

    if (fetchError) {
      console.error('❌ Error fetching staff:', fetchError.message);
      return;
    }

    console.log(`   Found ${allStaff.length} staff members\n`);

    // Step 2: Deactivate all staff first
    console.log('📋 Step 2: Deactivating all staff...');

    for (const staff of allStaff) {
      await supabase
        .from('staff')
        .update({ is_active: false, active: false })
        .eq('id', staff.id);
    }

    console.log('   ✅ All staff deactivated\n');

    // Step 3: Activate only the 3 we want to keep (use first occurrence of each name)
    console.log('📋 Step 3: Activating selected staff...\n');

    const activatedStaff = [];

    for (const staffName of ACTIVE_STAFF) {
      // Find first occurrence of this name
      const staffMember = allStaff.find(s =>
        (s.name === staffName || s.full_name === staffName)
      );

      if (staffMember) {
        const { error: activateError } = await supabase
          .from('staff')
          .update({ is_active: true, active: true })
          .eq('id', staffMember.id);

        if (activateError) {
          console.log(`   ⚠️  Failed to activate ${staffName}: ${activateError.message}`);
        } else {
          console.log(`   ✅ Activated: ${staffName} (ID: ${staffMember.id})`);
          activatedStaff.push(staffMember);
        }
      } else {
        console.log(`   ⚠️  Not found: ${staffName}`);
      }
    }

    console.log('');

    // Step 4: Show final result
    console.log('📋 Step 4: Fetching final active staff...');
    const { data: activeStaff, error: activeError } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true)
      .order('name');

    const { data: inactiveStaff, error: inactiveError } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', false)
      .order('name');

    console.log('\n' + '='.repeat(80));
    console.log('✅ ACTIVE STAFF (visible in dropdown):\n');

    if (activeStaff && activeStaff.length > 0) {
      activeStaff.forEach((staff, index) => {
        const zzpBadge = staff.zzp ? ' 🏢 ZZP' : '';
        console.log(`${index + 1}. ${staff.name || staff.full_name}${zzpBadge}`);
        console.log(`   Email: ${staff.email || 'Geen email'}`);
        console.log('');
      });
    } else {
      console.log('   Geen actieve medewerkers\n');
    }

    console.log('='.repeat(80));
    console.log('❌ INACTIVE STAFF (hidden from dropdown):\n');

    if (inactiveStaff && inactiveStaff.length > 0) {
      inactiveStaff.forEach((staff, index) => {
        console.log(`${index + 1}. ${staff.name || staff.full_name}`);
      });
    } else {
      console.log('   Geen inactieve medewerkers\n');
    }

    console.log('\n' + '='.repeat(80));
    console.log(`\n📊 SUMMARY:`);
    console.log(`   ✅ Active: ${activeStaff?.length || 0}`);
    console.log(`   ❌ Inactive: ${inactiveStaff?.length || 0}`);
    console.log(`   📋 Total: ${allStaff.length}\n`);

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

deactivateStaff();
