#!/usr/bin/env node

/**
 * Add Roles to Test Admin User via REST API
 */

const https = require('https');

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';
const USER_ID = 'c6b64453-53c7-4f52-99d8-acecdd841d37';
const ADMIN_EMAIL = 'admin@voormanapp.test';

console.log('====================================');
console.log('🔐 Adding roles to test admin');
console.log('====================================');
console.log('Email:', ADMIN_EMAIL);
console.log('User ID:', USER_ID);
console.log('====================================\n');

// Helper function to make HTTP requests
const makeRequest = (method, path, data = null) => {
  return new Promise((resolve, reject) => {
    const jsonData = data ? JSON.stringify(data) : null;

    const options = {
      hostname: new URL(SUPABASE_URL).hostname,
      port: 443,
      path: path,
      method: method,
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      }
    };

    if (jsonData) {
      options.headers['Content-Length'] = Buffer.byteLength(jsonData);
    }

    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(responseData ? JSON.parse(responseData) : null);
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

    if (jsonData) {
      req.write(jsonData);
    }
    req.end();
  });
};

(async () => {
  try {
    // Step 1: Create/Update Profile
    console.log('📝 Creating profile...');
    try {
      await makeRequest('POST', '/rest/v1/profiles', {
        id: USER_ID,
        email: ADMIN_EMAIL,
        full_name: 'Test Admin',
        phone: '+31612345678',
        active: true
      });
      console.log('✅ Profile created\n');
    } catch (error) {
      // If profile exists, update it
      if (error.message.includes('409') || error.message.includes('duplicate')) {
        console.log('⚠️  Profile exists, updating...');
        await makeRequest('PATCH', `/rest/v1/profiles?id=eq.${USER_ID}`, {
          full_name: 'Test Admin',
          phone: '+31612345678',
          active: true
        });
        console.log('✅ Profile updated\n');
      } else {
        throw error;
      }
    }

    // Step 2: Add ADMIN role
    console.log('📝 Adding ADMIN role...');
    try {
      await makeRequest('POST', '/rest/v1/user_roles', {
        user_id: USER_ID,
        role: 'ADMIN'
      });
      console.log('✅ ADMIN role added\n');
    } catch (error) {
      if (error.message.includes('409') || error.message.includes('duplicate')) {
        console.log('⚠️  ADMIN role already exists\n');
      } else {
        throw error;
      }
    }

    // Step 3: Add OFFICE role
    console.log('📝 Adding OFFICE role...');
    try {
      await makeRequest('POST', '/rest/v1/user_roles', {
        user_id: USER_ID,
        role: 'OFFICE'
      });
      console.log('✅ OFFICE role added\n');
    } catch (error) {
      if (error.message.includes('409') || error.message.includes('duplicate')) {
        console.log('⚠️  OFFICE role already exists\n');
      } else {
        throw error;
      }
    }

    // Step 4: Add FOREMAN role
    console.log('📝 Adding FOREMAN role...');
    try {
      await makeRequest('POST', '/rest/v1/user_roles', {
        user_id: USER_ID,
        role: 'FOREMAN'
      });
      console.log('✅ FOREMAN role added\n');
    } catch (error) {
      if (error.message.includes('409') || error.message.includes('duplicate')) {
        console.log('⚠️  FOREMAN role already exists\n');
      } else {
        throw error;
      }
    }

    // Step 5: Add CLIENT role
    console.log('📝 Adding CLIENT role...');
    try {
      await makeRequest('POST', '/rest/v1/user_roles', {
        user_id: USER_ID,
        role: 'CLIENT'
      });
      console.log('✅ CLIENT role added\n');
    } catch (error) {
      if (error.message.includes('409') || error.message.includes('duplicate')) {
        console.log('⚠️  CLIENT role already exists\n');
      } else {
        throw error;
      }
    }

    // Step 6: Verify roles
    console.log('📋 Verifying roles...');
    const profile = await makeRequest('GET', `/rest/v1/profiles?id=eq.${USER_ID}&select=*,user_roles(*)`);

    if (profile && profile.length > 0) {
      const user = profile[0];
      console.log('\n====================================');
      console.log('🎉 SUCCESS! All roles added');
      console.log('====================================');
      console.log('Email:', user.email);
      console.log('Full Name:', user.full_name);
      console.log('Active:', user.active);
      console.log('Roles:', user.user_roles.map(r => r.role).sort().join(', '));
      console.log('====================================');
      console.log('\n🚀 You can now login with:');
      console.log('Email:', ADMIN_EMAIL);
      console.log('Password: TestAdmin123!');
      console.log('====================================\n');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nPlease check:');
    console.error('1. Supabase service role key is correct');
    console.error('2. RLS policies allow service role to insert');
    console.error('3. Tables (profiles, user_roles) exist');
    process.exit(1);
  }
})();
