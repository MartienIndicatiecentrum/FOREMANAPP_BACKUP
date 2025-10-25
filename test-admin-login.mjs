import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testLogin() {
  try {
    console.log('🔐 Attempting to login as admin@voormanapp.demo...');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'admin@voormanapp.demo',
      password: 'Demo123456!'
    });

    if (error) {
      console.error('❌ Login failed:', error.message);
      console.error('Error details:', JSON.stringify(error, null, 2));
      process.exit(1);
    }

    console.log('✅ Login successful!');
    console.log('User ID:', data.user.id);
    console.log('User email:', data.user.email);
    console.log('Session expires at:', new Date(data.session.expires_at * 1000).toISOString());
    console.log('Access token (first 50 chars):', data.session.access_token.substring(0, 50) + '...');

    // Check user roles
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.user.id);

    if (rolesError) {
      console.error('⚠️ Could not fetch roles:', rolesError.message);
    } else {
      console.log('User roles:', roles.map(r => r.role).join(', '));
    }

    console.log('\n✅ Login test passed! You can now login at http://localhost:8083');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testLogin();
