#!/usr/bin/env node

/**
 * Create Test Admin User Script
 * Creates admin@voormanapp.test with TestAdmin123! password
 */

const https = require('https');

// Configuration
const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

// Test Admin credentials
const ADMIN_EMAIL = 'admin@voormanapp.test';
const ADMIN_PASSWORD = 'TestAdmin123!';
const ADMIN_NAME = 'Test Admin';
const ADMIN_PHONE = '+31612345678';

console.log('====================================');
console.log('🧪 Creating Test Admin User');
console.log('====================================');
console.log('Email:', ADMIN_EMAIL);
console.log('Password:', ADMIN_PASSWORD);
console.log('====================================\n');

// Create user via Supabase Auth Admin API
const createUser = () => {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: ADMIN_NAME,
        phone: ADMIN_PHONE
      }
    });

    const options = {
      hostname: new URL(SUPABASE_URL).hostname,
      port: 443,
      path: '/auth/v1/admin/users',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    };

    console.log('📝 Creating auth user...');

    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          const user = JSON.parse(responseData);
          console.log('✅ User created successfully!');
          console.log('User ID:', user.id);
          resolve(user);
        } else if (res.statusCode === 422 && responseData.includes('already been registered')) {
          console.log('⚠️  User already exists, continuing with role setup...');
          resolve({ existing: true });
        } else {
          console.error('❌ Failed to create user');
          console.error('Status:', res.statusCode);
          console.error('Response:', responseData);
          reject(new Error(`Failed to create user: ${res.statusCode}`));
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Request failed:', error);
      reject(error);
    });

    req.write(data);
    req.end();
  });
};

// Add roles via Supabase CLI
const addRoles = () => {
  return new Promise((resolve, reject) => {
    const { execSync } = require('child_process');

    const sqlScript = `
DO $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Get user ID
    SELECT id INTO v_user_id FROM auth.users WHERE email = '${ADMIN_EMAIL}';

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User not found: ${ADMIN_EMAIL}';
    END IF;

    -- Update profile
    INSERT INTO public.profiles (id, email, full_name, phone, active)
    VALUES (v_user_id, '${ADMIN_EMAIL}', '${ADMIN_NAME}', '${ADMIN_PHONE}', true)
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        active = true,
        updated_at = NOW();

    -- Add ADMIN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'ADMIN')
    ON CONFLICT DO NOTHING;

    -- Add OFFICE role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'OFFICE')
    ON CONFLICT DO NOTHING;

    -- Add FOREMAN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT DO NOTHING;

    -- Add CLIENT role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'CLIENT')
    ON CONFLICT DO NOTHING;

    RAISE NOTICE 'All roles added successfully';
END $$;

SELECT
    p.email,
    p.full_name,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as roles
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
WHERE p.email = '${ADMIN_EMAIL}'
GROUP BY p.email, p.full_name;
`;

    // Write SQL to temp file
    const fs = require('fs');
    const path = require('path');
    const tempFile = path.join(__dirname, 'temp_test_admin.sql');
    fs.writeFileSync(tempFile, sqlScript);

    console.log('\n📝 Adding roles via Supabase CLI...');

    try {
      const result = execSync(
        `supabase db execute -f temp_test_admin.sql --db-url "postgresql://postgres:Martienenanja1!@db.vqypzyhqgszgzbhwhitz.supabase.co:5432/postgres"`,
        {
          cwd: __dirname,
          encoding: 'utf-8',
          stdio: 'pipe'
        }
      );

      console.log('✅ Roles added successfully!');
      console.log(result);

      // Clean up temp file
      fs.unlinkSync(tempFile);

      resolve();
    } catch (error) {
      console.error('❌ Failed to add roles:', error.message);

      // Clean up temp file
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }

      reject(error);
    }
  });
};

// Main execution
(async () => {
  try {
    // Step 1: Create user
    const user = await createUser();

    // Wait for user creation to propagate
    console.log('\n⏳ Waiting for user creation to propagate...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Step 2: Add roles
    await addRoles();

    console.log('\n====================================');
    console.log('🎉 SUCCESS! Test Admin Setup Complete');
    console.log('====================================');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password:', ADMIN_PASSWORD);
    console.log('Roles: ADMIN, OFFICE, FOREMAN, CLIENT');
    console.log('====================================');
    console.log('\n🚀 You can now login with these credentials!');
    console.log('The PortalSwitcher will appear in the header.');
    console.log('====================================\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nAlternative: Run this SQL in Supabase Dashboard SQL Editor:');
    console.error('\nsupabase/migrations/create_multi_role_user.sql');
    console.error('\nOr use the production admin:');
    console.error('Email: admin@voormanapp.nl');
    console.error('Password: SuperAdmin123!');
    process.exit(1);
  }
})();
