import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

console.log('🔧 Resetting password for admin.test@voormanapp.nl...');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function resetPassword() {
  try {
    const newPassword = 'Test123456!';
    
    console.log('🔄 Updating password...');
    const { data, error } = await supabase.auth.admin.updateUserById(
      '2e7781f9-64dd-47aa-bace-451e931066f9', // admin.test@voormanapp.nl user ID
      { password: newPassword }
    );
    
    if (error) {
      console.error('❌ Password reset failed:', error.message);
      return false;
    }
    
    console.log('✅ Password reset successful');
    console.log('New password:', newPassword);
    
    // Test login with new password
    console.log('🔐 Testing login with new password...');
    const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_KEY.replace('service_role', 'anon'), // Use anon key for auth
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin.test@voormanapp.nl',
        password: newPassword,
      }),
    });
    
    if (!authResponse.ok) {
      const errorData = await authResponse.json();
      console.error('❌ Login test failed:', errorData);
      return false;
    }
    
    const authData = await authResponse.json();
    console.log('✅ Login test successful');
    console.log('User ID:', authData.user?.id);
    
    return true;
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    return false;
  }
}

resetPassword().then(success => {
  console.log(success ? '🎉 Password reset and login test successful!' : '💥 Password reset failed!');
  process.exit(success ? 0 : 1);
});



