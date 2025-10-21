/**
 * Add Super Admin roles to existing user
 *
 * Usage: First create user via Supabase Studio UI, then run this script
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseServiceKey)

console.log('\n🚀 ADDING SUPER ADMIN ROLES')
console.log('=' .repeat(60) + '\n')

async function addSuperAdminRoles() {
  try {
    const email = 'superadmin@test.nl'

    // Find user by looking for staff with this email
    const { data: staffData } = await supabase
      .from('staff')
      .select('user_id, id, name')
      .eq('email', email)
      .single()

    let userId

    if (staffData?.user_id) {
      userId = staffData.user_id
      console.log('✅ Found existing staff with user_id:', userId)
    } else {
      console.log('⚠️  No staff found with email:', email)
      console.log('\nCreating staff entry without user_id...\n')

      // Create staff without user (will link later)
      const { data: newStaff } = await supabase
        .from('staff')
        .insert({
          name: 'Super Admin',
          email: email,
          hourly_rate: 75.00,
          zzp: false,
          is_active: true
        })
        .select()
        .single()

      console.log('✅ Staff entry created:', newStaff?.id)

      // Now try to find user from profiles
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .single()

      if (profileData) {
        userId = profileData.id
        console.log('✅ Found user in profiles:', userId)

        // Link staff to user
        await supabase
          .from('staff')
          .update({ user_id: userId })
          .eq('email', email)

        console.log('✅ Linked staff to user\n')
      } else {
        console.error('❌ User not found. Please create user first via Supabase Studio UI.')
        console.log('\nSteps:')
        console.log('1. Open http://127.0.0.1:55433')
        console.log('2. Go to Authentication → Users')
        console.log('3. Click "Add user"')
        console.log('4. Email: superadmin@test.nl')
        console.log('5. Password: SuperAdmin123!')
        console.log('6. Check "Auto Confirm User"')
        console.log('7. Click "Create user"')
        console.log('8. Run this script again\n')
        process.exit(1)
      }
    }

    // Add all roles
    console.log('📋 Adding roles...\n')

    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']
    for (const role of roles) {
      const { error } = await supabase
        .from('user_roles')
        .upsert({
          user_id: userId,
          role: role
        }, { onConflict: 'user_id,role' })

      if (error) {
        console.log(`   ❌ ${role}:`, error.message)
      } else {
        console.log(`   ✅ ${role}`)
      }
    }

    // Create profile
    console.log('\n📋 Creating profile...')
    await supabase.from('profiles').upsert({
      id: userId,
      email: email,
      full_name: 'Super Admin'
    })
    console.log('   ✅ Profile created')

    // Create client portal user
    console.log('\n📋 Creating client portal user...')
    await supabase.from('client_portal_users').upsert({
      id: userId,
      email: email,
      full_name: 'Super Admin',
      is_active: true
    })
    console.log('   ✅ Client portal user created')

    // Link to client
    console.log('\n📋 Linking to client...')
    const { data: clients } = await supabase
      .from('clients')
      .select('id, name')
      .limit(1)

    if (clients && clients.length > 0) {
      await supabase.from('user_client_access').upsert({
        user_id: userId,
        client_id: clients[0].id,
        can_approve: true,
        can_reject: true,
        can_view_history: true
      }, { onConflict: 'user_id,client_id' })

      console.log('   ✅ Linked to:', clients[0].name)
    }

    console.log('\n' + '='.repeat(60))
    console.log('✅ SUPER ADMIN ROLES ADDED SUCCESSFULLY!')
    console.log('='.repeat(60))
    console.log('\n📧 Email: superadmin@test.nl')
    console.log('🔑 Password: SuperAdmin123!')
    console.log('👤 User ID:', userId)
    console.log('\n🎯 Portal Access:')
    console.log('   ✅ Admin Panel → /admin')
    console.log('   ✅ Office Portal → /office')
    console.log('   ✅ Foreman App → /foreman')
    console.log('   ✅ Client Portal → /client\n')

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    process.exit(1)
  }
}

addSuperAdminRoles()
