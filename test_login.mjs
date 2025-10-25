import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const TEST_EMAIL = 'admin@voormanapp.demo';
const TEST_PASSWORD = 'Demo123456';
const userId = 'f58e0a05-6060-48d8-be02-a0bc4131c263';

console.log('🔐 TESTING CLIENT PORTAL LOGIN\n');
console.log('═══════════════════════════════════════════════\n');

// Test 1: Try login with ANON key (same as frontend)
console.log('1️⃣ Testing login with ANON key (same as frontend)...\n');

const anonClient = createClient(supabaseUrl, supabaseAnonKey);

try {
  const { data, error } = await anonClient.auth.signInWithPassword({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });

  if (error) {
    console.error('❌ Login FAILED with anon key');
    console.error('Error code:', error.status);
    console.error('Error message:', error.message);
    console.error('Full error:', JSON.stringify(error, null, 2));
  } else {
    console.log('✅ Login SUCCESSFUL with anon key!');
    console.log('User ID:', data.user.id);
    console.log('Email:', data.user.email);
    console.log('Session token:', data.session.access_token.substring(0, 20) + '...');
  }
} catch (err) {
  console.error('❌ Exception during login:', err.message);
}

// Test 2: Reset password to ensure it's correct
console.log('\n\n2️⃣ Resetting password to ensure it matches...\n');

const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

try {
  const { data: updateData, error: updateError } = await adminClient.auth.admin.updateUserById(
    userId,
    { password: TEST_PASSWORD }
  );

  if (updateError) {
    console.error('❌ Password reset FAILED');
    console.error('Error:', updateError.message);
  } else {
    console.log('✅ Password reset SUCCESSFUL');
    console.log('User ID:', updateData.user.id);
    console.log('Email:', updateData.user.email);
  }
} catch (err) {
  console.error('❌ Exception during password reset:', err.message);
}

// Test 3: Try login again after password reset
console.log('\n\n3️⃣ Testing login again after password reset...\n');

try {
  const { data, error } = await anonClient.auth.signInWithPassword({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });

  if (error) {
    console.error('❌ Login FAILED after password reset');
    console.error('Error code:', error.status);
    console.error('Error message:', error.message);

    // Check if it's an email confirmation issue
    if (error.message.includes('Email not confirmed')) {
      console.log('\n⚠️  Email not confirmed. Confirming now...');

      const { error: confirmError } = await adminClient.auth.admin.updateUserById(
        userId,
        { email_confirm: true }
      );

      if (confirmError) {
        console.error('❌ Email confirmation failed:', confirmError.message);
      } else {
        console.log('✅ Email confirmed. Try login again...');

        const { data: retryData, error: retryError } = await anonClient.auth.signInWithPassword({
          email: TEST_EMAIL,
          password: TEST_PASSWORD,
        });

        if (retryError) {
          console.error('❌ Login still failed:', retryError.message);
        } else {
          console.log('✅ Login SUCCESSFUL after email confirmation!');
          console.log('User ID:', retryData.user.id);
        }
      }
    }
  } else {
    console.log('✅ Login SUCCESSFUL after password reset!');
    console.log('User ID:', data.user.id);
    console.log('Email:', data.user.email);
    console.log('Email confirmed:', data.user.email_confirmed_at ? 'Yes' : 'No');
  }
} catch (err) {
  console.error('❌ Exception during login retry:', err.message);
}

// Test 4: Verify user configuration
console.log('\n\n4️⃣ Verifying user configuration in database...\n');

try {
  // Check user_roles
  const { data: roles, error: rolesError } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (rolesError) {
    console.error('❌ Error checking roles:', rolesError.message);
  } else {
    console.log(`✅ User roles: ${roles.map(r => r.role).join(', ')}`);

    if (!roles.find(r => r.role === 'CLIENT')) {
      console.error('⚠️  WARNING: User missing CLIENT role!');
    }
  }

  // Check client_portal_users
  const { data: portalUser, error: portalError } = await adminClient
    .from('client_portal_users')
    .select('*')
    .eq('id', userId)
    .single();

  if (portalError) {
    console.error('❌ Error checking client_portal_users:', portalError.message);
  } else {
    console.log(`✅ Client portal user: ${portalUser.email} (Active: ${portalUser.is_active})`);
  }

  // Check client_access
  const { data: access, error: accessError } = await adminClient
    .from('client_access')
    .select('client_id, client:clients(name)')
    .eq('user_id', userId);

  if (accessError) {
    console.error('❌ Error checking client_access:', accessError.message);
  } else {
    console.log(`✅ Client access: ${access.length} clients`);
    access.forEach(a => {
      console.log(`   - ${a.client?.name || 'Unknown'}`);
    });
  }

} catch (err) {
  console.error('❌ Exception during verification:', err.message);
}

console.log('\n\n═══════════════════════════════════════════════\n');
console.log('📋 FINAL CREDENTIALS\n');
console.log('Email:    admin@voormanapp.demo');
console.log('Password: Demo123456');
console.log('URL:      http://localhost:8080/portal/login');
console.log('\n═══════════════════════════════════════════════\n');
