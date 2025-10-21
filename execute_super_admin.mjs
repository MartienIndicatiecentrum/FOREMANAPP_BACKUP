/**
 * Execute Super Admin creation via direct SQL
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { readFileSync } from 'fs'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

console.log('\n🚀 EXECUTING SUPER ADMIN CREATION SQL')
console.log('=' .repeat(60))
console.log(`📡 Database: ${supabaseUrl}`)
console.log('='.repeat(60) + '\n')

async function executeSuperAdminSQL() {
  try {
    // Read SQL file
    const sql = readFileSync('create_super_admin_direct.sql', 'utf-8')

    console.log('📋 Executing SQL script...\n')

    // Execute via RPC (this won't work for DDL, so we need to use pg directly)
    // Instead, let's create the user step by step via JavaScript

    const userId = crypto.randomUUID()
    const email = 'superadmin@test.nl'
    const fullName = 'Super Admin'

    console.log('👤 Creating user with ID:', userId, '\n')

    // Step 1: Create in auth.users (we need to do this via admin API workaround)
    // Since admin API doesn't work locally, we'll use a manual INSERT

    // For now, let's use a simpler approach - create via Supabase signUp
    // and then add the roles

    console.log('⚠️  Note: For local Supabase, we need to use a different approach.\n')
    console.log('Please run the following command in Supabase Studio SQL Editor:\n')
    console.log('━'.repeat(60))
    console.log(sql)
    console.log('━'.repeat(60))
    console.log('\nOr access Supabase Studio at: http://127.0.0.1:55433')
    console.log('\nNavigate to: SQL Editor → New Query → Paste the SQL → Run\n')

    // Alternative: Try to at least create the profile and roles
    console.log('Attempting to create profile and roles for existing user...\n')

    // Check if user exists
    const { data: existingStaff } = await supabase
      .from('staff')
      .select('user_id')
      .eq('email', email)
      .single()

    if (existingStaff?.user_id) {
      console.log('✅ Found existing user, adding roles...\n')
      const existingUserId = existingStaff.user_id

      // Add roles
      const roles = ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']
      for (const role of roles) {
        await supabase.from('user_roles').upsert({
          user_id: existingUserId,
          role: role
        }, { onConflict: 'user_id,role' })
        console.log(`   ✅ ${role} role added`)
      }

      console.log('\n✅ Roles updated for existing user!\n')
    } else {
      console.log('⚠️  No existing user found. Please create via Supabase Studio.\n')
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    process.exit(1)
  }
}

executeSuperAdminSQL()
