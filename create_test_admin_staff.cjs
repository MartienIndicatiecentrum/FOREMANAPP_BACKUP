#!/usr/bin/env node

/**
 * Create Staff Record for Test Admin
 */

const https = require('https');

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';
const USER_ID = 'c6b64453-53c7-4f52-99d8-acecdd841d37';
const ADMIN_EMAIL = 'admin@voormanapp.test';

console.log('====================================');
console.log('👷 Creating Staff Record for Test Admin');
console.log('====================================');
console.log('Email:', ADMIN_EMAIL);
console.log('User ID:', USER_ID);
console.log('====================================\n');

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
    // Step 1: Check if staff record already exists
    console.log('📋 Checking for existing staff record...');
    const existingStaff = await makeRequest('GET', `/rest/v1/staff?user_id=eq.${USER_ID}`);

    if (existingStaff && existingStaff.length > 0) {
      console.log('⚠️  Staff record already exists!');
      console.log('   - ID:', existingStaff[0].id);
      console.log('   - Name:', existingStaff[0].full_name);
      console.log('   - Function:', existingStaff[0].functie);
      console.log('\n====================================');
      console.log('✅ Staff record is ready');
      console.log('====================================\n');
      return;
    }

    // Step 2: Create staff record
    console.log('📝 Creating staff record...');
    const staffData = {
      user_id: USER_ID,
      full_name: 'Test Admin',
      email: ADMIN_EMAIL,
      phone: '+31612345678',
      functie: 'VOORMAN',
      external: false,
      active: true,
      zzp: 'false'
    };

    const staff = await makeRequest('POST', '/rest/v1/staff', staffData);

    if (staff && staff.length > 0) {
      const createdStaff = staff[0];
      console.log('✅ Staff record created successfully!');
      console.log('   - ID:', createdStaff.id);
      console.log('   - Name:', createdStaff.full_name);
      console.log('   - Email:', createdStaff.email);
      console.log('   - Function:', createdStaff.functie);
      console.log('   - Active:', createdStaff.active);
    }

    // Step 3: Verify the complete setup
    console.log('\n📋 Verifying complete setup...');

    const profile = await makeRequest('GET', `/rest/v1/profiles?id=eq.${USER_ID}`);
    const roles = await makeRequest('GET', `/rest/v1/user_roles?user_id=eq.${USER_ID}`);
    const staffRecords = await makeRequest('GET', `/rest/v1/staff?user_id=eq.${USER_ID}`);

    console.log('\n====================================');
    console.log('🎉 COMPLETE SETUP VERIFICATION');
    console.log('====================================');

    if (profile && profile.length > 0) {
      console.log('✅ Profile: ' + profile[0].full_name);
    }

    if (roles && roles.length > 0) {
      console.log('✅ Roles: ' + roles.map(r => r.role).sort().join(', '));
    }

    if (staffRecords && staffRecords.length > 0) {
      console.log('✅ Staff: ' + staffRecords[0].full_name + ' (' + staffRecords[0].functie + ')');
    }

    console.log('====================================');
    console.log('\n🚀 You can now use the Foreman portal!');
    console.log('   Email: ' + ADMIN_EMAIL);
    console.log('   Password: TestAdmin123!');
    console.log('====================================\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);

    if (error.message.includes('409') || error.message.includes('duplicate')) {
      console.log('\n✅ Staff record may already exist');
      console.log('Try logging in and creating a timesheet');
    } else {
      console.error('\nPlease check:');
      console.error('1. Supabase service role key is correct');
      console.error('2. RLS policies allow service role to insert');
      console.error('3. Staff table exists with correct columns');
      process.exit(1);
    }
  }
})();
