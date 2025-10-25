#!/usr/bin/env node
/**
 * Setup Foreman Test User
 * Creates a test user and links it to an existing staff record (Jan Jansen)
 * so that the Foreman portal can display mock timesheets.
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables: VITE_SUPABASE_URL or VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Test user credentials
const TEST_USER_EMAIL = 'jan.jansen@voormanapp.nl';
const TEST_USER_PASSWORD = 'Test1234!';
const STAFF_ID = 'a0000001-0001-0001-0001-000000000001'; // Jan Jansen from seed.sql

async function setupForemanTestUser() {
  console.log('🚀 Starting Foreman test user setup...\n');

  try {
    // Step 1: Check if user already exists
    console.log('📋 Step 1: Checking if user already exists...');
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();

    if (listError) {
      console.error('❌ Error listing users:', listError.message);
      throw listError;
    }

    const existingUser = existingUsers.users.find(u => u.email === TEST_USER_EMAIL);
    let userId;

    if (existingUser) {
      console.log(`✅ User already exists: ${existingUser.id}`);
      userId = existingUser.id;
    } else {
      // Step 2: Create user in auth.users
      console.log('\n📋 Step 2: Creating test user in auth.users...');
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: TEST_USER_EMAIL,
        password: TEST_USER_PASSWORD,
        email_confirm: true,
        user_metadata: {
          full_name: 'Jan Jansen',
          role: 'FOREMAN'
        }
      });

      if (createError) {
        console.error('❌ Error creating user:', createError.message);
        throw createError;
      }

      userId = newUser.user.id;
      console.log(`✅ User created: ${userId}`);
      console.log(`   Email: ${TEST_USER_EMAIL}`);
      console.log(`   Password: ${TEST_USER_PASSWORD}`);
    }

    // Step 3: Create profile entry
    console.log('\n📋 Step 3: Creating/updating profile entry...');
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email: TEST_USER_EMAIL,
        full_name: 'Jan Jansen',
        updated_at: new Date().toISOString()
      });

    if (profileError) {
      console.error('❌ Error creating profile:', profileError.message);
      throw profileError;
    }
    console.log('✅ Profile created/updated');

    // Step 4: Link user to staff record
    console.log('\n📋 Step 4: Linking user to staff record...');
    const { error: staffError } = await supabase
      .from('staff')
      .update({ user_id: userId })
      .eq('id', STAFF_ID);

    if (staffError) {
      console.error('❌ Error updating staff record:', staffError.message);
      throw staffError;
    }
    console.log(`✅ Staff record updated: ${STAFF_ID} linked to user ${userId}`);

    // Step 5: Add FOREMAN role
    console.log('\n📋 Step 5: Adding FOREMAN role...');
    const { error: roleError } = await supabase
      .from('user_roles')
      .upsert({
        user_id: userId,
        role: 'FOREMAN'
      }, {
        onConflict: 'user_id,role'
      });

    if (roleError) {
      console.error('❌ Error adding role:', roleError.message);
      throw roleError;
    }
    console.log('✅ FOREMAN role added');

    // Step 6: Verify timesheets exist for this foreman
    console.log('\n📋 Step 6: Verifying timesheets...');
    const { data: timesheets, error: timesheetError } = await supabase
      .from('timesheets')
      .select('id, date, status')
      .eq('foreman_id', STAFF_ID);

    if (timesheetError) {
      console.error('❌ Error checking timesheets:', timesheetError.message);
      throw timesheetError;
    }

    console.log(`✅ Found ${timesheets.length} timesheets for this foreman:`);
    timesheets.forEach(ts => {
      console.log(`   - ${ts.date} (${ts.status})`);
    });

    // Success summary
    console.log('\n🎉 SUCCESS! Test user setup complete!\n');
    console.log('═══════════════════════════════════════');
    console.log('Login Credentials:');
    console.log('═══════════════════════════════════════');
    console.log(`Email:    ${TEST_USER_EMAIL}`);
    console.log(`Password: ${TEST_USER_PASSWORD}`);
    console.log('═══════════════════════════════════════\n');
    console.log('You can now log in to the Foreman portal and see the mock timesheets!');
    console.log('URL: http://localhost:5173/auth\n');

  } catch (error) {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  }
}

// Run the setup
setupForemanTestUser();
