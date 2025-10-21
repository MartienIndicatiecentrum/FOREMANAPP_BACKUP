/**
 * Verify Super Admin setup
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseServiceKey)

console.log('\n🔍 VERIFYING SUPER ADMIN SETUP')
console.log('='.repeat(60) + '\n')

async function verifySuperAdmin() {
  try {
    const email = 'superadmin@test.nl'

    // Check profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('email', email)
      .single()

    if (!profile) {
      console.log('❌ Profile not found')
      console.log('\nUser does not exist. Please create first.\n')
      process.exit(1)
    }

    console.log('✅ Profile found')
    console.log('   ID:', profile.id)
    console.log('   Name:', profile.full_name)
    console.log('   Email:', profile.email, '\n')

    // Check roles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', profile.id)

    console.log('📋 Roles:')
    const expectedRoles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']
    expectedRoles.forEach(role => {
      const hasRole = roles?.some(r => r.role === role)
      console.log('   ' + (hasRole ? '✅' : '❌') + ' ' + role)
    })
    console.log('')

    // Check staff
    const { data: staff } = await supabase
      .from('staff')
      .select('id, name')
      .eq('user_id', profile.id)
      .single()

    console.log('👷 Staff Entry:')
    if (staff) {
      console.log('   ✅ Found (ID:', staff.id + ')')
    } else {
      console.log('   ❌ Not found')
    }
    console.log('')

    // Check client portal user
    const { data: clientPortalUser } = await supabase
      .from('client_portal_users')
      .select('id, is_active')
      .eq('id', profile.id)
      .single()

    console.log('👥 Client Portal User:')
    if (clientPortalUser) {
      console.log('   ✅ Found')
    } else {
      console.log('   ❌ Not found')
    }
    console.log('')

    // Summary
    const allRolesPresent = expectedRoles.every(role =>
      roles?.some(r => r.role === role)
    )

    console.log('='.repeat(60))
    if (allRolesPresent && staff && clientPortalUser) {
      console.log('✅ SUPER ADMIN FULLY CONFIGURED!')
      console.log('='.repeat(60))
      console.log('\n🎯 Available Portals:')
      console.log('   • Admin Panel → http://localhost:5173/admin')
      console.log('   • Office Portal → http://localhost:5173/office')
      console.log('   • Foreman App → http://localhost:5173/foreman')
      console.log('   • Client Portal → http://localhost:5173/client')
      console.log('\n📧 Login: superadmin@test.nl')
      console.log('🔑 Password: SuperAdmin123!\n')
    } else {
      console.log('⚠️  SUPER ADMIN PARTIALLY CONFIGURED')
      console.log('='.repeat(60))
      console.log('\nRun: node add_super_admin_roles.mjs\n')
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    process.exit(1)
  }
}

verifySuperAdmin()
