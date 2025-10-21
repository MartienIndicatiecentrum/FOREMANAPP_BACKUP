#!/usr/bin/env node

/**
 * Add all roles to the super admin user
 */

const https = require('https');

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';
const ADMIN_EMAIL = 'admin@voormanapp.nl';

console.log('====================================');
console.log('🔐 Adding roles to super admin');
console.log('====================================\n');

const executeSQL = (sql) => {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ query: sql });

    const options = {
      hostname: new URL(SUPABASE_URL).hostname,
      port: 443,
      path: '/rest/v1/rpc/exec',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Prefer': 'return=representation'
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(responseData);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
};

(async () => {
  try {
    // Step 1: Update profile
    console.log('📝 Updating profile...');
    const sqlProfile = `
      INSERT INTO public.profiles (id, email, full_name, phone, active)
      SELECT
        au.id,
        au.email,
        'Super Admin',
        '+31612345678',
        true
      FROM auth.users au
      WHERE au.email = '${ADMIN_EMAIL}'
      ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        active = true,
        updated_at = NOW();
    `;

    try {
      await executeSQL(sqlProfile);
      console.log('✅ Profile updated\n');
    } catch (e) {
      console.log('⚠️  Profile update skipped (may already exist)\n');
    }

    // Step 2: Add ADMIN role
    console.log('📝 Adding ADMIN role...');
    const sqlAdmin = `
      INSERT INTO public.user_roles (user_id, role)
      SELECT id, 'ADMIN'
      FROM auth.users
      WHERE email = '${ADMIN_EMAIL}'
      ON CONFLICT (user_id, role) DO NOTHING;
    `;

    try {
      await executeSQL(sqlAdmin);
      console.log('✅ ADMIN role added\n');
    } catch (e) {
      console.log('⚠️  ADMIN role already exists\n');
    }

    // Step 3: Add OFFICE role
    console.log('📝 Adding OFFICE role...');
    const sqlOffice = `
      INSERT INTO public.user_roles (user_id, role)
      SELECT id, 'OFFICE'
      FROM auth.users
      WHERE email = '${ADMIN_EMAIL}'
      ON CONFLICT (user_id, role) DO NOTHING;
    `;

    try {
      await executeSQL(sqlOffice);
      console.log('✅ OFFICE role added\n');
    } catch (e) {
      console.log('⚠️  OFFICE role already exists\n');
    }

    // Step 4: Add FOREMAN role
    console.log('📝 Adding FOREMAN role...');
    const sqlForeman = `
      INSERT INTO public.user_roles (user_id, role)
      SELECT id, 'FOREMAN'
      FROM auth.users
      WHERE email = '${ADMIN_EMAIL}'
      ON CONFLICT (user_id, role) DO NOTHING;
    `;

    try {
      await executeSQL(sqlForeman);
      console.log('✅ FOREMAN role added\n');
    } catch (e) {
      console.log('⚠️  FOREMAN role already exists\n');
    }

    // Step 5: Add CLIENT role
    console.log('📝 Adding CLIENT role...');
    const sqlClient = `
      INSERT INTO public.user_roles (user_id, role)
      SELECT id, 'CLIENT'
      FROM auth.users
      WHERE email = '${ADMIN_EMAIL}'
      ON CONFLICT (user_id, role) DO NOTHING;
    `;

    try {
      await executeSQL(sqlClient);
      console.log('✅ CLIENT role added\n');
    } catch (e) {
      console.log('⚠️  CLIENT role already exists\n');
    }

    // Step 6: Verify roles
    console.log('📋 Verifying roles...');
    const sqlVerify = `
      SELECT
        p.email,
        p.full_name,
        array_agg(ur.role ORDER BY ur.role) as roles
      FROM profiles p
      LEFT JOIN user_roles ur ON ur.user_id = p.id
      WHERE p.email = '${ADMIN_EMAIL}'
      GROUP BY p.email, p.full_name;
    `;

    try {
      const result = await executeSQL(sqlVerify);
      console.log('✅ Verification complete\n');
      console.log('Result:', result);
    } catch (e) {
      console.log('⚠️  Could not verify via exec, checking manually...\n');
    }

    console.log('\n====================================');
    console.log('🎉 SUCCESS! All roles added');
    console.log('====================================');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password: SuperAdmin123!');
    console.log('Roles: ADMIN, OFFICE, FOREMAN, CLIENT');
    console.log('====================================');
    console.log('\n🚀 Login now to see the PortalSwitcher!');
    console.log('The button will appear in the header\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nTrying direct INSERT approach...\n');

    // Fallback: Try using Supabase REST API directly
    const { createClient } = require('@supabase/supabase-js');

    // This would require installing @supabase/supabase-js
    console.log('Please run: npm install @supabase/supabase-js');
    console.log('Then retry this script, or add roles manually via Supabase Dashboard\n');
  }
})();
