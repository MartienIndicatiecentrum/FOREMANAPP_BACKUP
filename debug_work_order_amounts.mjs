import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
)

async function debugWorkOrderAmounts() {
  console.log('🔍 Debugging Work Order Amounts...\n')

  // Get the work order ID from the URL
  const workOrderId = '4d37fa6d-3869-4fec-b8ea-b6be31d08520'

  // Fetch work order with weekly statement
  const { data: workOrder, error: woError } = await supabase
    .from('work_orders')
    .select(`
      id,
      work_order_number,
      status,
      total_costs,
      btw_percentage,
      btw_amount,
      total_including_btw,
      weekly_statement_id,
      weekly_statements!inner(
        id,
        week_number,
        year,
        total_hours,
        total_cost,
        total_staff_costs,
        total_machine_costs
      )
    `)
    .eq('id', workOrderId)
    .single()

  if (woError) {
    console.error('❌ Error fetching work order:', woError)
    return
  }

  console.log('📄 Work Order Data:')
  console.log('  ID:', workOrder.id)
  console.log('  Number:', workOrder.work_order_number)
  console.log('  Status:', workOrder.status)
  console.log('  Total Costs:', workOrder.total_costs)
  console.log('  BTW Percentage:', workOrder.btw_percentage)
  console.log('  BTW Amount:', workOrder.btw_amount)
  console.log('  Total Including BTW:', workOrder.total_including_btw)
  console.log('\n📊 Weekly Statement Data:')
  console.log('  ID:', workOrder.weekly_statements.id)
  console.log('  Week:', workOrder.weekly_statements.week_number, '/', workOrder.weekly_statements.year)
  console.log('  Total Hours:', workOrder.weekly_statements.total_hours)
  console.log('  Total Cost:', workOrder.weekly_statements.total_cost)
  console.log('  Staff Costs:', workOrder.weekly_statements.total_staff_costs)
  console.log('  Machine Costs:', workOrder.weekly_statements.total_machine_costs)

  // Check if amounts are null or 0
  if (!workOrder.total_costs || workOrder.total_costs === 0) {
    console.log('\n⚠️  PROBLEM: Work order total_costs is 0 or null!')
    console.log('   This means the work order was created without calculating costs.')
    console.log('   Need to update work order with weekly statement costs.')
  }

  if (!workOrder.weekly_statements.total_cost || workOrder.weekly_statements.total_cost === 0) {
    console.log('\n⚠️  PROBLEM: Weekly statement total_cost is 0 or null!')
    console.log('   This means the weekly statement was generated without calculating costs.')
    console.log('   Need to recalculate costs based on timesheets and rate cards.')
  }
}

debugWorkOrderAmounts()
