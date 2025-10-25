import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function verifyFix() {
  console.log('\n✅ Verification Report\n');
  console.log('=' .repeat(60));

  // 1. Verify WO-2025-0013 is fixed
  console.log('\n1️⃣ Checking WO-2025-0013...');
  const { data: wo, error: woError } = await supabase
    .from('work_orders')
    .select('work_order_number, total_costs, btw_amount, total_including_btw, status')
    .eq('work_order_number', 'WO-2025-0013')
    .single();

  if (woError) {
    console.error('❌ Error:', woError);
  } else {
    console.log('✅ WO-2025-0013:');
    console.log('   - Total costs: €' + wo.total_costs);
    console.log('   - BTW amount: €' + wo.btw_amount.toFixed(2));
    console.log('   - Total incl. BTW: €' + wo.total_including_btw.toFixed(2));
    console.log('   - Status:', wo.status);

    if (wo.total_costs > 0) {
      console.log('\n   ✅ Fix verified - costs are now correct!');
    } else {
      console.log('\n   ❌ Still has €0 costs - fix failed');
    }
  }

  // 2. Check for other work orders with €0 costs
  console.log('\n2️⃣ Checking for other affected work orders...');
  const { data: zeroWOs, error: zeroError } = await supabase
    .from('work_orders')
    .select('work_order_number, created_at, status, total_costs, btw_amount')
    .eq('total_costs', 0)
    .order('created_at', { ascending: false });

  if (zeroError) {
    console.error('❌ Error:', zeroError);
  } else {
    if (zeroWOs && zeroWOs.length > 0) {
      console.log(`\n⚠️  Found ${zeroWOs.length} work order(s) with €0 costs:\n`);
      zeroWOs.forEach(wo => {
        console.log(`   - ${wo.work_order_number} (${wo.status}) - Created: ${new Date(wo.created_at).toLocaleString('nl-NL')}`);
      });
    } else {
      console.log('\n✅ No other work orders with €0 costs found!');
    }
  }

  // 3. Summary of all work orders
  console.log('\n3️⃣ Summary of all work orders...');
  const { data: allWOs, error: allError } = await supabase
    .from('work_orders')
    .select('work_order_number, total_costs, total_including_btw, status')
    .order('work_order_number', { ascending: false })
    .limit(10);

  if (allError) {
    console.error('❌ Error:', allError);
  } else {
    console.log('\nRecent work orders:');
    allWOs?.forEach(wo => {
      const status = wo.total_costs === 0 ? '❌' : '✅';
      console.log(`   ${status} ${wo.work_order_number}: €${wo.total_costs} (€${wo.total_including_btw.toFixed(2)} incl. BTW) - ${wo.status}`);
    });
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n🎉 Verification complete!\n');
}

verifyFix().catch(console.error);
