import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkDates() {
  // Check work order creation date
  const { data: wo } = await supabase
    .from('work_orders')
    .select('id, work_order_number, created_at, updated_at')
    .eq('work_order_number', 'WO-2025-0013')
    .single();

  console.log('\n📅 Work Order WO-2025-0013:');
  console.log('Created:', wo?.created_at);
  console.log('Updated:', wo?.updated_at);

  // Check weekly statement creation date
  const { data: ws } = await supabase
    .from('weekly_statements')
    .select('id, created_at, updated_at')
    .eq('id', wo?.weekly_statement_id)
    .single();

  console.log('\n📅 Weekly Statement:');
  console.log('Created:', ws?.created_at);
  console.log('Updated:', ws?.updated_at);

  // Check if there are OTHER work orders with correct costs
  const { data: otherWOs } = await supabase
    .from('work_orders')
    .select('work_order_number, total_costs, created_at')
    .neq('total_costs', 0)
    .order('created_at', { ascending: false })
    .limit(5);

  console.log('\n💰 Other Work Orders with Costs:');
  console.log(otherWOs);
}

checkDates().catch(console.error);
