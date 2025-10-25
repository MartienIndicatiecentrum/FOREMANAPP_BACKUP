import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

async function testEdgeFunction() {
  console.log('🧪 Testing send-invoice Edge Function...\n')

  // First, sign in to get a session
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'admin@voormanapp.demo',
    password: 'Demo123456!'
  })

  if (authError) {
    console.error('❌ Auth error:', authError)
    return
  }

  console.log('✅ Authenticated as:', authData.user.email)
  console.log('   Session token:', authData.session.access_token.substring(0, 20) + '...')
  console.log('')

  // Test the Edge Function
  console.log('📤 Calling send-invoice Edge Function...')
  console.log('   Work Order ID: 4d37fa6d-3869-4fec-b8ea-b6be31d08520')
  console.log('   Customer Email: martienstrik@hotmail.com')
  console.log('   Invoice Number: FACT-2025-0014')
  console.log('')

  const { data, error } = await supabase.functions.invoke('send-invoice', {
    body: {
      workOrderId: '4d37fa6d-3869-4fec-b8ea-b6be31d08520',
      customerEmail: 'martienstrik@hotmail.com',
      invoiceNumber: 'FACT-2025-0014'
    }
  })

  if (error) {
    console.error('❌ Edge Function Error:', error)
    console.error('   Message:', error.message)
    console.error('   Context:', error.context)
    return
  }

  console.log('✅ Edge Function Response:')
  console.log('   Success:', data.success)
  console.log('   Message:', data.message)
  if (data.emailId) {
    console.log('   Email ID:', data.emailId)
  }
  if (data.error) {
    console.log('   Error:', data.error)
  }
}

testEdgeFunction()
