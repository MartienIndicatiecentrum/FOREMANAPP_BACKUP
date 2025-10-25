import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function verifyTestUser() {
  console.log('Checking for test user in database...\n');

  try {
    // Check auth.users
    const { data: authUsers, error: authError } = await supabase
      .from('users')
      .select('id, email, email_confirmed_at')
      .eq('email', 'admin.test@voormanapp.nl')
      .limit(1)
      .single();

    if (authError && authError.code !== 'PGRST116') {
      console.log('Auth users query error:', authError);
    } else if (authUsers) {
      console.log('✅ Auth user found:', authUsers);
    } else {
      console.log('❌ Auth user not found');
    }

    // Check profiles
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', '2e7781f9-64dd-47aa-bace-451e931066f9')
      .limit(1)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.log('\nProfiles query error:', profileError);
    } else if (profiles) {
      console.log('\n✅ Profile found:', profiles);
    } else {
      console.log('\n❌ Profile not found');
    }

    // Check user_roles
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', '2e7781f9-64dd-47aa-bace-451e931066f9');

    if (rolesError) {
      console.log('\nUser roles query error:', rolesError);
    } else if (roles && roles.length > 0) {
      console.log('\n✅ User roles found:', roles);
    } else {
      console.log('\n❌ User roles not found');
    }

    // Test authentication
    console.log('\n\nTesting authentication...');
    const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
      email: 'admin.test@voormanapp.nl',
      password: 'Test123456!'
    });

    if (signInError) {
      console.log('❌ Sign in error:', signInError);
    } else {
      console.log('✅ Sign in successful!');
      console.log('User:', authData.user?.email);
      console.log('Session:', authData.session ? 'Active' : 'None');
    }

  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

verifyTestUser();
