import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
)

async function fixWorkOrderAmounts() {
  console.log('🔧 Fixing Work Order Amounts...\n')

  const workOrderId = '4d37fa6d-3869-4fec-b8ea-b6be31d08520'

  // Get weekly statement total_cost
  const { data: workOrder, error: fetchError } = await supabase
    .from('work_orders')
    .select(`
      id,
      work_order_number,
      weekly_statements!inner(total_cost)
    `)
    .eq('id', workOrderId)
    .single()

  if (fetchError) {
    console.error('❌ Error fetching work order:', fetchError)
    return
  }

  const totalCost = workOrder.weekly_statements.total_cost || 0
  const btwPercentage = 21
  const btwAmount = totalCost * (btwPercentage / 100)
  const totalIncludingBtw = totalCost + btwAmount

  console.log('📊 Calculated Amounts:')
  console.log('  Total Cost (excl BTW):', totalCost)
  console.log('  BTW (21%):', btwAmount)
  console.log('  Total Including BTW:', totalIncludingBtw)
  console.log('')

  // Update work order with correct amounts
  const { data: updated, error: updateError } = await supabase
    .from('work_orders')
    .update({
      total_costs: totalCost,
      btw_percentage: btwPercentage,
      btw_amount: btwAmount,
      total_including_btw: totalIncludingBtw
    })
    .eq('id', workOrderId)
    .select()
    .single()

  if (updateError) {
    console.error('❌ Error updating work order:', updateError)
    return
  }

  console.log('✅ Work Order Updated Successfully!')
  console.log('  Work Order:', updated.work_order_number)
  console.log('  Total Costs:', updated.total_costs)
  console.log('  BTW Amount:', updated.btw_amount)
  console.log('  Total Including BTW:', updated.total_including_btw)
}

fixWorkOrderAmounts()
