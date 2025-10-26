import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:55421';
const SUPABASE_SERVICE_KEY = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz';

console.log('🔧 Creating test user in local Supabase...');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createTestUser() {
  try {
    const email = 'admin.test@voormanapp.nl';
    const password = 'Test123456!';
    
    console.log('👤 Creating user:', email);
    
    // Create user using admin API
    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, // Auto-confirm email for local development
      user_metadata: {
        full_name: 'Admin Test'
      }
    });
    
    if (userError) {
      console.error('❌ Error creating user:', userError.message);
      return false;
    }
    
    console.log('✅ User created successfully');
    console.log('User ID:', userData.user.id);
    console.log('Email:', userData.user.email);
    
    // Test login with the new user
    console.log('🔐 Testing login...');
    const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'apikey': 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', // Use publishable key for auth
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    });
    
    if (!authResponse.ok) {
      const errorData = await authResponse.json();
      console.error('❌ Login test failed:', errorData);
      return false;
    }
    
    const authData = await authResponse.json();
    console.log('✅ Login test successful');
    console.log('Auth token received');
    
    return true;
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    return false;
  }
}

createTestUser().then(success => {
  console.log(success ? '🎉 User created and login test successful!' : '💥 User creation failed!');
  process.exit(success ? 0 : 1);
});



