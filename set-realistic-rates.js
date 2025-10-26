import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Realistische bouw sector tarieven 2025 (loondienst basis)
const FUNCTION_RATES = {
  'Bouwvakker/Hulp': 23.00,
  'Timmerman': 33.00,
  'Metselaar': 35.00,
  'Loodgieter': 38.00,
  'Elektricien': 42.00,
  'Schilder': 30.00,
  'Stukadoor': 33.00,
  'Voeger': 34.00,
  'Grondwerker': 27.50,
  'Kraanmachinist': 39.00,
  'Stratenmaker': 30.00
};

// Medewerker configuratie
const STAFF_CONFIG = {
  'Ahmed Hassan': {
    function: 'Elektricien',
    rate: 55.00,  // ZZP tarief (+30% markup)
    zzp: true,
    zzp_company_name: 'Hassan Elektrotechniek'
  },
  'Anna de Jong': {
    function: 'Metselaar',
    rate: 35.00,
    zzp: false,
    zzp_company_name: null
  },
  'Jan Kats': {
    function: 'Bouwvakker/Hulp',
    rate: 23.00,
    zzp: false,
    zzp_company_name: null
  }
};

async function setRealisticRates() {
  console.log('💰 Setting realistic rates for functions and staff...\n');

  try {
    // Step 1: Update function rates
    console.log('📋 Step 1: Updating function hourly rates...\n');

    const { data: functions, error: funcError } = await supabase
      .from('functions')
      .select('*');

    if (funcError) {
      console.error('❌ Error fetching functions:', funcError.message);
      return;
    }

    for (const func of functions) {
      const functionName = func.name || func.description;
      const rate = FUNCTION_RATES[functionName];

      if (rate) {
        const { error: updateError } = await supabase
          .from('functions')
          .update({ hourly_rate: rate })
          .eq('id', func.id);

        if (updateError) {
          console.log(`   ⚠️  Failed to update ${functionName}: ${updateError.message}`);
        } else {
          console.log(`   ✅ ${functionName}: €${rate}/uur`);
        }
      }
    }

    console.log('');

    // Step 2: Update staff functions and rates
    console.log('📋 Step 2: Updating staff functions and rates...\n');

    const { data: activeStaff, error: staffError } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true);

    if (staffError) {
      console.error('❌ Error fetching staff:', staffError.message);
      return;
    }

    for (const staff of activeStaff) {
      const staffName = staff.name || staff.full_name;
      const config = STAFF_CONFIG[staffName];

      if (config) {
        const { error: updateError } = await supabase
          .from('staff')
          .update({
            functie: config.function,
            hourly_rate: config.rate,
            zzp: config.zzp,
            zzp_company_name: config.zzp_company_name
          })
          .eq('id', staff.id);

        if (updateError) {
          console.log(`   ⚠️  Failed to update ${staffName}: ${updateError.message}`);
        } else {
          const zzpBadge = config.zzp ? ' 🏢 ZZP' : '';
          console.log(`   ✅ ${staffName}${zzpBadge}`);
          console.log(`      Functie: ${config.function}`);
          console.log(`      Tarief: €${config.rate}/uur`);
          if (config.zzp_company_name) {
            console.log(`      Bedrijf: ${config.zzp_company_name}`);
          }
          console.log('');
        }
      }
    }

    // Step 3: Show final overview
    console.log('='.repeat(80));
    console.log('\n📊 FINAL OVERVIEW:\n');

    console.log('💼 FUNCTION RATES:\n');
    const { data: updatedFunctions } = await supabase
      .from('functions')
      .select('*')
      .order('hourly_rate', { ascending: false });

    if (updatedFunctions) {
      updatedFunctions.forEach((func, index) => {
        const rate = func.hourly_rate || 0;
        console.log(`${index + 1}. ${func.name}: €${rate.toFixed(2)}/uur`);
      });
    }

    console.log('\n' + '='.repeat(80));
    console.log('\n👥 STAFF OVERVIEW:\n');

    const { data: finalStaff } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true)
      .order('hourly_rate', { ascending: false });

    if (finalStaff) {
      finalStaff.forEach((staff, index) => {
        const zzpBadge = staff.zzp ? ' 🏢 ZZP' : '';
        console.log(`${index + 1}. ${staff.name || staff.full_name}${zzpBadge}`);
        console.log(`   Functie: ${staff.functie || 'Niet ingesteld'}`);
        console.log(`   Tarief: €${(staff.hourly_rate || 0).toFixed(2)}/uur`);
        if (staff.zzp_company_name) {
          console.log(`   Bedrijf: ${staff.zzp_company_name}`);
        }
        console.log('');
      });
    }

    console.log('='.repeat(80));
    console.log('\n✅ Realistische tarieven ingesteld!\n');

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

setRealisticRates();
