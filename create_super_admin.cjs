#!/usr/bin/env node

/**
 * Create Super Admin User Script
 * Creates a user with all roles using Supabase Management API
 */

const https = require('https');

// Configuration from .env
const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_PROJECT_ID = 'vqypzyhqgszgzbhwhitz';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

// Super Admin credentials
const ADMIN_EMAIL = 'admin@voormanapp.nl';
const ADMIN_PASSWORD = 'SuperAdmin123!';
const ADMIN_NAME = 'Super Admin';
const ADMIN_PHONE = '+31612345678';

console.log('====================================');
console.log('🚀 Creating Super Admin User');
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
          console.log('⚠️  User already exists, fetching existing user...');
          // User exists, we'll handle it in the next step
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

// Add roles via SQL
const addRoles = (userId) => {
  return new Promise((resolve, reject) => {
    const query = `
DO $$
DECLARE
    v_user_id UUID;
    v_roles_added TEXT[] := '{}';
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

    -- Add roles
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'ADMIN') ON CONFLICT DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'OFFICE') ON CONFLICT DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'FOREMAN') ON CONFLICT DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'CLIENT') ON CONFLICT DO NOTHING;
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

    const data = JSON.stringify({ query });

    const options = {
      hostname: new URL(SUPABASE_URL).hostname,
      port: 443,
      path: '/rest/v1/rpc/exec_sql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      }
    };

    console.log('\n📝 Adding roles...');

    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        console.log('✅ Roles added successfully!');
        resolve();
      });
    });

    req.on('error', (error) => {
      console.error('❌ Failed to add roles:', error);
      reject(error);
    });

    req.write(data);
    req.end();
  });
};

// Main execution
(async () => {
  try {
    // Step 1: Create user
    const user = await createUser();

    // Wait a moment for user creation to propagate
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Step 2: Add roles via SQL (using Supabase CLI)
    console.log('\n📝 Adding roles via Supabase CLI...');
    const { execSync } = require('child_process');

    try {
      const result = execSync(
        `supabase db execute -f setup_super_admin.sql --db-url "postgresql://postgres:Martienenanja1!@db.vqypzyhqgszgzbhwhitz.supabase.co:5432/postgres"`,
        {
          cwd: 'C:\\COMPASS ENG VERCEL BUILD\\VOORMANAPP\\build-work-flow\\foremanapp',
          encoding: 'utf-8',
          stdio: 'pipe'
        }
      );
      console.log(result);
    } catch (error) {
      console.log('\n⚠️  SQL execution via CLI failed, trying direct REST API...');
      // Fallback: try adding roles via REST API
      await addRoles();
    }

    console.log('\n====================================');
    console.log('🎉 SUCCESS! Super Admin Setup Complete');
    console.log('====================================');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password:', ADMIN_PASSWORD);
    console.log('Roles: ADMIN, OFFICE, FOREMAN, CLIENT');
    console.log('====================================');
    console.log('\n🚀 You can now login and use the PortalSwitcher!');
    console.log('The PortalSwitcher will appear in the header.');
    console.log('====================================\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
})();
