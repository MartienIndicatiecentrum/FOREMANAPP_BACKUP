import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function investigateWorkOrder() {
  console.log('\n🔍 Investigating WO-2025-0013...\n');

  // 1. Check work order data
  console.log('1️⃣ Work Order Data:');
  const { data: workOrder, error: woError } = await supabase
    .from('work_orders')
    .select('id, work_order_number, status, total_costs, btw_amount, total_including_btw, weekly_statement_id')
    .eq('work_order_number', 'WO-2025-0013')
    .single();

  if (woError) {
    console.error('❌ Error fetching work order:', woError);
  } else {
    console.log(workOrder);
  }

  if (!workOrder) return;

  // 2. Check weekly statement
  console.log('\n2️⃣ Weekly Statement Data:');
  const { data: weeklyStatement, error: wsError } = await supabase
    .from('weekly_statements')
    .select('id, week_number, year, total_hours, total_cost, status, project_id')
    .eq('id', workOrder.weekly_statement_id)
    .single();

  if (wsError) {
    console.error('❌ Error fetching weekly statement:', wsError);
  } else {
    console.log(weeklyStatement);
  }

  // 3. Check timesheets linked to this weekly statement
  console.log('\n3️⃣ Related Timesheets:');
  const { data: timesheets, error: tsError } = await supabase
    .from('timesheets')
    .select('id, date, week_number, year, status, project_id')
    .eq('week_number', weeklyStatement?.week_number)
    .eq('year', weeklyStatement?.year)
    .eq('project_id', weeklyStatement?.project_id);

  if (tsError) {
    console.error('❌ Error fetching timesheets:', tsError);
  } else {
    console.log(`Found ${timesheets?.length || 0} timesheets`);
    console.log(timesheets);
  }

  // 4. Check timesheet entries
  if (timesheets && timesheets.length > 0) {
    console.log('\n4️⃣ Timesheet Entries:');
    const timesheetIds = timesheets.map(t => t.id);
    const { data: entries, error: entriesError } = await supabase
      .from('timesheet_entries')
      .select('id, timesheet_id, staff_id, function_id, hours_decimal, regular_hours, overtime_hours')
      .in('timesheet_id', timesheetIds);

    if (entriesError) {
      console.error('❌ Error fetching entries:', entriesError);
    } else {
      console.log(`Found ${entries?.length || 0} entries`);
      console.log(entries);
    }
  }

  // 5. Check rate cards
  console.log('\n5️⃣ Rate Cards Configuration:');
  const { data: rateCounts, error: rcError } = await supabase
    .from('rate_cards')
    .select('id, function_id, machine_id, rate, scope');

  if (rcError) {
    console.error('❌ Error fetching rate cards:', rcError);
  } else {
    console.log(`Total rate cards: ${rateCounts?.length || 0}`);
    const functionRates = rateCounts?.filter(rc => rc.function_id) || [];
    const machineRates = rateCounts?.filter(rc => rc.machine_id) || [];
    console.log(`- Function rates: ${functionRates.length}`);
    console.log(`- Machine rates: ${machineRates.length}`);
    console.log('\nSample rate cards:');
    console.log(rateCounts?.slice(0, 5));
  }
}

investigateWorkOrder().catch(console.error);
