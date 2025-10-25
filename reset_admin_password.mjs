import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function resetPassword() {
  console.log('🔍 Finding user...');

  const { data: users } = await supabase.auth.admin.listUsers();
  const user = users?.users?.find(u => u.email === 'admin@voormanapp.demo');

  if (!user) {
    console.error('❌ User not found!');
    process.exit(1);
  }

  console.log('✅ User found:', user.id);
  console.log('📧 Email confirmed:', user.email_confirmed_at ? 'Yes' : 'No');

  // Update user to ensure email is confirmed and password is set
  console.log('🔑 Resetting password...');
  const { data: updatedUser, error } = await supabase.auth.admin.updateUserById(
    user.id,
    {
      password: 'admin123',
      email_confirm: true
    }
  );

  if (error) {
    console.error('❌ Error updating user:', error);
    process.exit(1);
  }

  console.log('✅ Password reset successfully!');
  console.log('📧 Email: admin@voormanapp.demo');
  console.log('🔑 Password: admin123');
  console.log('📝 Email confirmed:', updatedUser.user.email_confirmed_at ? 'Yes' : 'No');
}

resetPassword().catch(console.error);
