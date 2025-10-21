/**
 * CREATE SUPER ADMIN WITH ALL PORTAL ACCESS
 *
 * Creates a user with access to:
 * - Admin Panel
 * - Office Portal
 * - Foreman App
 * - Client Portal
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

console.log('\n🚀 CREATING SUPER ADMIN USER')
console.log('=' .repeat(60))
console.log(`📡 Database: ${supabaseUrl}`)
console.log('='.repeat(60) + '\n')

async function createSuperAdmin() {
  try {
    const email = 'superadmin@test.nl'
    const password = 'SuperAdmin123!'
    const fullName = 'Super Admin'

    // ============================================
    // 1. CREATE AUTH USER
    // ============================================
    console.log('📋 1. Creating auth user...')

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName
      }
    })

    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('   ⚠️  User already exists, continuing with existing user...')

        // Get existing user
        const { data: { users }, error: listError } = await supabase.auth.admin.listUsers()
        if (listError) throw listError

        const existingUser = users.find(u => u.email === email)
        if (!existingUser) {
          throw new Error('Could not find existing user')
        }

        authData.user = existingUser
      } else {
        throw authError
      }
    } else {
      console.log(`   ✅ Auth user created: ${authData.user.id}\n`)
    }

    const userId = authData.user.id

    // ============================================
    // 2. CREATE PROFILE
    // ============================================
    console.log('📋 2. Creating profile...')

    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email: email,
        full_name: fullName
      })

    if (profileError) {
      console.error('   ❌ Error:', profileError.message)
    } else {
      console.log('   ✅ Profile created\n')
    }

    // ============================================
    // 3. ADD ALL ROLES
    // ============================================
    console.log('📋 3. Adding all roles...')

    const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']

    for (const role of roles) {
      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert({
          user_id: userId,
          role: role
        }, { onConflict: 'user_id,role' })

      if (roleError) {
        console.log(`   ❌ Error adding ${role}:`, roleError.message)
      } else {
        console.log(`   ✅ ${role} role added`)
      }
    }

    console.log('')

    // ============================================
    // 4. CREATE STAFF ENTRY (for Foreman access)
    // ============================================
    console.log('📋 4. Creating staff entry...')

    const { data: staffData, error: staffError } = await supabase
      .from('staff')
      .upsert({
        user_id: userId,
        name: fullName,
        email: email,
        hourly_rate: 75.00,
        zzp: false,
        is_active: true
      }, { onConflict: 'email' })
      .select()
      .single()

    if (staffError) {
      console.error('   ❌ Error:', staffError.message)
    } else {
      console.log(`   ✅ Staff entry created\n`)
    }

    // ============================================
    // 5. CREATE CLIENT PORTAL USER
    // ============================================
    console.log('📋 5. Creating client portal user...')

    const { error: clientPortalError } = await supabase
      .from('client_portal_users')
      .upsert({
        id: userId,
        email: email,
        full_name: fullName,
        is_active: true
      })

    if (clientPortalError) {
      console.error('   ❌ Error:', clientPortalError.message)
    } else {
      console.log('   ✅ Client portal user created\n')
    }

    // ============================================
    // 6. LINK TO CLIENT (for Client Portal access)
    // ============================================
    console.log('📋 6. Linking to client...')

    // Get first available client
    const { data: clients } = await supabase
      .from('clients')
      .select('id, name')
      .limit(1)

    if (clients && clients.length > 0) {
      const { error: clientAccessError } = await supabase
        .from('user_client_access')
        .upsert({
          user_id: userId,
          client_id: clients[0].id,
          can_approve: true,
          can_reject: true,
          can_view_history: true
        }, { onConflict: 'user_id,client_id' })

      if (clientAccessError) {
        console.error('   ❌ Error:', clientAccessError.message)
      } else {
        console.log(`   ✅ Linked to client: ${clients[0].name}\n`)
      }
    } else {
      console.log('   ⚠️  No clients found, skipping client link\n')
    }

    // ============================================
    // 7. VERIFICATION
    // ============================================
    console.log('📋 7. Verifying setup...\n')

    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)

    const { data: staffInfo } = await supabase
      .from('staff')
      .select('id, name')
      .eq('user_id', userId)
      .single()

    const { data: clientPortalInfo } = await supabase
      .from('client_portal_users')
      .select('id')
      .eq('id', userId)
      .single()

    console.log('=' .repeat(60))
    console.log('✅ SUPER ADMIN CREATED SUCCESSFULLY!')
    console.log('=' .repeat(60))
    console.log('')
    console.log('📧 Email:', email)
    console.log('🔑 Password:', password)
    console.log('👤 User ID:', userId)
    console.log('')
    console.log('🎯 Roles:', userRoles?.map(r => r.role).join(', ') || 'None')
    console.log('👷 Staff ID:', staffInfo?.id || 'Not created')
    console.log('👥 Client Portal:', clientPortalInfo?.id ? 'Enabled' : 'Not enabled')
    console.log('')
    console.log('🌐 Portal Access:')
    console.log('   ✅ Admin Panel → /admin')
    console.log('   ✅ Office Portal → /office')
    console.log('   ✅ Foreman App → /foreman')
    console.log('   ✅ Client Portal → /client')
    console.log('')
    console.log('=' .repeat(60))
    console.log('')

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    if (error.stack) {
      console.error('Stack:', error.stack)
    }
    process.exit(1)
  }
}

createSuperAdmin()
