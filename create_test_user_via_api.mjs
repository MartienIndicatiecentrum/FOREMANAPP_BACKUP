/**
 * Create test user via Supabase signUp API (works better with local setup)
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseAnonKey)

console.log('\n🔐 CREATING USER VIA SIGNUP API')
console.log('=' .repeat(60) + '\n')

async function createUserViaSignup() {
  try {
    const email = 'test@admin.nl'
    const password = 'Admin123!'

    // Sign up via the public API
    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: 'Test Admin'
        }
      }
    })

    if (error) {
      console.error('❌ Error:', error.message)
      process.exit(1)
    }

    console.log('✅ User created via signUp API')
    console.log('   User ID:', data.user?.id)
    console.log('   Email:', data.user?.email)
    console.log('\n📧 Email:', email)
    console.log('🔑 Password:', password)
    console.log('\nNow adding roles...\n')

    // Now add roles via service role
    const supabaseService = createClient(supabaseUrl, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY)

    const userId = data.user.id

    // Add all roles
    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']
    for (const role of roles) {
      await supabaseService.from('user_roles').insert({
        user_id: userId,
        role: role
      })
      console.log(`   ✅ ${role} added`)
    }

    // Create profile
    await supabaseService.from('profiles').upsert({
      id: userId,
      email: email,
      full_name: 'Test Admin'
    })
    console.log('\n✅ Profile created')

    // Create staff
    await supabaseService.from('staff').insert({
      user_id: userId,
      name: 'Test Admin',
      email: email,
      hourly_rate: 75.00,
      zzp: false,
      is_active: true
    })
    console.log('✅ Staff created')

    // Create client portal user
    await supabaseService.from('client_portal_users').insert({
      id: userId,
      email: email,
      full_name: 'Test Admin',
      is_active: true
    })
    console.log('✅ Client portal user created')

    // Link to client
    const { data: clients } = await supabaseService
      .from('clients')
      .select('id')
      .limit(1)

    if (clients && clients.length > 0) {
      await supabaseService.from('user_client_access').insert({
        user_id: userId,
        client_id: clients[0].id,
        can_approve: true,
        can_reject: true,
        can_view_history: true
      })
      console.log('✅ Client access granted')
    }

    console.log('\n' + '='.repeat(60))
    console.log('✅ TEST ADMIN CREATED!')
    console.log('='.repeat(60))
    console.log('\n📧 Login: test@admin.nl')
    console.log('🔑 Password: Admin123!')
    console.log('\nTry logging in now!\n')

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    process.exit(1)
  }
}

createUserViaSignup()
