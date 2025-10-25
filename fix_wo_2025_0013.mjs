import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function fixWorkOrder() {
  console.log('\n🔧 Fixing WO-2025-0013...\n');

  // 1. Get work order with weekly statement
  const { data: workOrder, error: woError } = await supabase
    .from('work_orders')
    .select('id, work_order_number, weekly_statement_id, total_costs, btw_amount, total_including_btw')
    .eq('work_order_number', 'WO-2025-0013')
    .single();

  if (woError) {
    console.error('❌ Error fetching work order:', woError);
    return;
  }

  console.log('Current work order data:', workOrder);

  // 2. Get weekly statement costs
  const { data: weeklyStatement, error: wsError } = await supabase
    .from('weekly_statements')
    .select('total_cost')
    .eq('id', workOrder.weekly_statement_id)
    .single();

  if (wsError) {
    console.error('❌ Error fetching weekly statement:', wsError);
    return;
  }

  console.log('\nWeekly statement data:', weeklyStatement);

  // 3. Calculate correct values (21% BTW is standard in NL)
  const totalCosts = weeklyStatement.total_cost || 0;
  const btwPercentage = 0.21; // 21% BTW
  const btwAmount = totalCosts * btwPercentage;
  const totalIncludingBtw = totalCosts + btwAmount;

  console.log('\n📊 Calculated values:');
  console.log('Total costs:', totalCosts);
  console.log('BTW percentage:', (btwPercentage * 100).toFixed(0) + '%');
  console.log('BTW amount:', btwAmount.toFixed(2));
  console.log('Total including BTW:', totalIncludingBtw.toFixed(2));

  // 4. Update work order
  const { error: updateError } = await supabase
    .from('work_orders')
    .update({
      total_costs: totalCosts,
      btw_amount: btwAmount,
      total_including_btw: totalIncludingBtw
    })
    .eq('id', workOrder.id);

  if (updateError) {
    console.error('\n❌ Error updating work order:', updateError);
    return;
  }

  console.log('\n✅ Work order WO-2025-0013 updated successfully!');

  // 5. Verify update
  const { data: updatedWO } = await supabase
    .from('work_orders')
    .select('work_order_number, total_costs, btw_amount, total_including_btw')
    .eq('work_order_number', 'WO-2025-0013')
    .single();

  console.log('\n🔍 Verification - Updated work order:');
  console.log(updatedWO);
}

fixWorkOrder().catch(console.error);
