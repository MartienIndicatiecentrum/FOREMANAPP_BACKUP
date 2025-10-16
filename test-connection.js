// Test Supabase connection and authentication
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log('🔍 Testing Supabase Connection...\n');
console.log('URL:', SUPABASE_URL);
console.log('Key:', SUPABASE_KEY ? `${SUPABASE_KEY.substring(0, 20)}...` : 'MISSING');

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testConnection() {
  try {
    // Test 1: Check if we can connect to the database
    console.log('\n✅ Test 1: Database Connection');
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);

    if (profileError) {
      console.log('❌ Error:', profileError.message);
      console.log('   Hint: Mogelijk zijn de migraties niet uitgevoerd op de cloud database');
    } else {
      console.log('✓ Database connection successful');
    }

    // Test 2: Check if user_roles table exists
    console.log('\n✅ Test 2: User Roles Table');
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('count')
      .limit(1);

    if (rolesError) {
      console.log('❌ Error:', rolesError.message);
    } else {
      console.log('✓ User roles table exists');
    }

    // Test 3: List existing users (admin only - will likely fail)
    console.log('\n✅ Test 3: Check Authentication');
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.log('⚠️  Cannot list users (expected - requires service role key)');
    } else {
      console.log(`✓ Found ${users?.length || 0} users in the system`);
    }

    // Test 4: Try a test signup
    console.log('\n✅ Test 4: Test Signup Flow');
    const testEmail = `test-${Date.now()}@example.com`;
    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email: testEmail,
      password: 'TestPassword123!',
      options: {
        data: {
          full_name: 'Test User'
        }
      }
    });

    if (signupError) {
      console.log('❌ Signup Error:', signupError.message);
    } else {
      console.log('✓ Signup successful!');
      console.log('  User ID:', signupData.user?.id);
      console.log('  Email:', signupData.user?.email);
      console.log('\n⚠️  Note: Check your email for verification link');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testConnection();
