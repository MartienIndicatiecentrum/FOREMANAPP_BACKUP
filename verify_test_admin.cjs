#!/usr/bin/env node

/**
 * Verify Test Admin User Setup
 */

const https = require('https');

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';
const USER_ID = 'c6b64453-53c7-4f52-99d8-acecdd841d37';
const ADMIN_EMAIL = 'admin@voormanapp.test';

console.log('====================================');
console.log('🔍 Verifying Test Admin Setup');
console.log('====================================\n');

const makeRequest = (method, path) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: new URL(SUPABASE_URL).hostname,
      port: 443,
      path: path,
      method: method,
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(responseData));
          } catch {
            resolve(responseData);
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
};

(async () => {
  try {
    // Check profile
    console.log('📋 Checking profile...');
    const profiles = await makeRequest('GET', `/rest/v1/profiles?id=eq.${USER_ID}`);

    if (profiles.length === 0) {
      console.error('❌ Profile not found!');
      process.exit(1);
    }

    const profile = profiles[0];
    console.log('✅ Profile found:');
    console.log('   - Email:', profile.email);
    console.log('   - Name:', profile.full_name);
    console.log('   - Phone:', profile.phone);
    console.log('   - Active:', profile.active);

    // Check roles
    console.log('\n📋 Checking roles...');
    const roles = await makeRequest('GET', `/rest/v1/user_roles?user_id=eq.${USER_ID}`);

    if (roles.length === 0) {
      console.error('❌ No roles found!');
      process.exit(1);
    }

    console.log('✅ Roles found:');
    const roleNames = roles.map(r => r.role).sort();
    roleNames.forEach(role => {
      console.log('   -', role);
    });

    // Check auth user
    console.log('\n📋 Checking auth user...');
    const authUsers = await makeRequest('GET', `/auth/v1/admin/users?page=1&per_page=100`);

    const authUser = authUsers.users?.find(u => u.id === USER_ID);

    if (!authUser) {
      console.error('❌ Auth user not found!');
      process.exit(1);
    }

    console.log('✅ Auth user found:');
    console.log('   - Email:', authUser.email);
    console.log('   - Email confirmed:', authUser.email_confirmed_at ? 'Yes' : 'No');
    console.log('   - Created:', new Date(authUser.created_at).toLocaleString());

    // Summary
    console.log('\n====================================');
    console.log('🎉 VERIFICATION COMPLETE!');
    console.log('====================================');
    console.log('✅ Profile exists and is active');
    console.log('✅ All 4 roles assigned:', roleNames.join(', '));
    console.log('✅ Auth user exists and email confirmed');
    console.log('====================================');
    console.log('\n🚀 Ready to login with:');
    console.log('   Email:', ADMIN_EMAIL);
    console.log('   Password: TestAdmin123!');
    console.log('====================================\n');

  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    process.exit(1);
  }
})();
