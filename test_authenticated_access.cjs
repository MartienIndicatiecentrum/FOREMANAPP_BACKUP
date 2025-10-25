const { createClient } = require('@supabase/supabase-js');

// Test with anon key but simulate authenticated user
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAuthenticatedAccess() {
  console.log('🔍 Testing authenticated access...');

  try {
    const clientUserId = '92f5a057-9f17-46e5-b366-4f6ccb62433a';

    // First, sign in to get an authenticated session
    console.log('🔐 Signing in...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'client@amsterdam.nl',
      password: 'ClientPassword123!'
    });

    if (authError) {
      console.error('❌ Auth error:', authError);
      return;
    }

    console.log('✅ Signed in successfully:', authData.user?.email);

    // Now test the queries with authenticated session
    console.log('👤 Testing client_portal_users access...');
    const { data: portalUser, error: portalError } = await supabase
      .from('client_portal_users')
      .select('id, email, full_name, is_active')
      .eq('id', clientUserId);

    if (portalError) {
      console.error('❌ Portal user error:', portalError);
    } else {
      console.log('✅ Portal user data:', portalUser);
    }

    // Test client_access access
    console.log('🔐 Testing client_access access...');
    const { data: access, error: accessError } = await supabase
      .from('client_access')
      .select('*')
      .eq('user_id', clientUserId);

    if (accessError) {
      console.error('❌ Client access error:', accessError);
    } else {
      console.log('✅ Client access data:', access);
    }

    // Test clients access
    console.log('🏢 Testing clients access...');
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('*')
      .eq('id', '11111111-1111-1111-1111-111111111111');

    if (clientsError) {
      console.error('❌ Clients error:', clientsError);
    } else {
      console.log('✅ Clients data:', clients);
    }

    // Sign out
    await supabase.auth.signOut();
    console.log('🔓 Signed out');

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
testAuthenticatedAccess();


