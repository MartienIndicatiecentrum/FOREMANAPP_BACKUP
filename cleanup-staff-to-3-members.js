import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const KEEP_STAFF_NAMES = ['Ahmed Hassan', 'Anna de Jong', 'Jan Kats'];

async function cleanupStaff() {
  console.log('🧹 Cleaning up staff table to 3 members...\n');
  console.log('✅ Keeping: Ahmed Hassan, Anna de Jong, Jan Kats\n');

  try {
    // Step 1: Get all current staff
    console.log('📋 Step 1: Fetching all staff...');
    const { data: allStaff, error: fetchError } = await supabase
      .from('staff')
      .select('*');

    if (fetchError) {
      console.error('❌ Error fetching staff:', fetchError.message);
      return;
    }

    console.log(`   Found ${allStaff.length} staff members\n`);

    // Step 2: Find one Ahmed Hassan and one Anna de Jong to keep
    const ahmedToKeep = allStaff.find(s => s.name === 'Ahmed Hassan' || s.full_name === 'Ahmed Hassan');
    const annaToKeep = allStaff.find(s => s.name === 'Anna de Jong' || s.full_name === 'Anna de Jong');
    const janKatsExists = allStaff.find(s => s.name === 'Jan Kats' || s.full_name === 'Jan Kats');

    const idsToKeep = [];

    if (ahmedToKeep) {
      idsToKeep.push(ahmedToKeep.id);
      console.log(`✅ Keeping Ahmed Hassan (ID: ${ahmedToKeep.id})`);
    }

    if (annaToKeep) {
      idsToKeep.push(annaToKeep.id);
      console.log(`✅ Keeping Anna de Jong (ID: ${annaToKeep.id})`);
    }

    if (janKatsExists) {
      idsToKeep.push(janKatsExists.id);
      console.log(`✅ Keeping Jan Kats (ID: ${janKatsExists.id})`);
    }

    console.log('');

    // Step 3: Delete all other staff members
    console.log('📋 Step 2: Deleting other staff members...');

    // Delete each staff member that is not in the keep list
    let deleteCount = 0;
    for (const staff of allStaff) {
      if (!idsToKeep.includes(staff.id)) {
        const { error: deleteError } = await supabase
          .from('staff')
          .delete()
          .eq('id', staff.id);

        if (deleteError) {
          console.log(`   ⚠️  Failed to delete ${staff.name}: ${deleteError.message}`);
        } else {
          deleteCount++;
        }
      }
    }

    console.log(`   ✅ Deleted ${deleteCount} staff members\n`);

    // Step 4: Add Jan Kats if not exists
    if (!janKatsExists) {
      console.log('📋 Step 3: Adding Jan Kats...');

      const { data: newStaff, error: insertError } = await supabase
        .from('staff')
        .insert({
          name: 'Jan Kats',
          full_name: 'Jan Kats',
          email: 'jan.kats@example.nl',
          hourly_rate: 25.00,
          zzp: false,
          is_active: true,
          active: true,
          functie: 'Medewerker'
        })
        .select()
        .single();

      if (insertError) {
        console.error('❌ Error adding Jan Kats:', insertError.message);
      } else {
        console.log(`   ✅ Added Jan Kats (ID: ${newStaff.id})\n`);
      }
    } else {
      console.log('📋 Step 3: Jan Kats already exists, skipping...\n');
    }

    // Step 5: Show final result
    console.log('📋 Step 4: Fetching final staff list...');
    const { data: finalStaff, error: finalError } = await supabase
      .from('staff')
      .select('*')
      .order('name');

    if (!finalError && finalStaff) {
      console.log('\n' + '='.repeat(80));
      console.log('🎉 FINAL STAFF LIST:\n');
      finalStaff.forEach((staff, index) => {
        const zzpBadge = staff.zzp ? ' 🏢 ZZP' : '';
        console.log(`${index + 1}. ${staff.name || staff.full_name}${zzpBadge}`);
        console.log(`   Email: ${staff.email || 'Geen email'}`);
        console.log(`   Functie: ${staff.functie || 'Geen functie'}`);
        console.log('');
      });
      console.log('='.repeat(80));
      console.log(`\n✅ Total staff: ${finalStaff.length}\n`);
    }

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

cleanupStaff();
