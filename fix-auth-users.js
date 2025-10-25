import { createClient } from '@supabase/supabase-js';
import pkg from 'pg';
const { Client } = pkg;

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const dbClient = new Client({
  connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
});

async function fixAuthUsers() {
  try {
    await dbClient.connect();
    console.log('✅ Connected to database');

    // Step 1: Delete existing auth users
    console.log('\n🗑️  Deleting existing auth users...');
    await dbClient.query(`
      DELETE FROM auth.users WHERE email IN ('admin@voormanapp.demo', 'client@voormanapp.demo');
    `);
    console.log('✅ Existing auth users deleted');

    // Step 2: Create admin user via Supabase Auth Admin API
    console.log('\n👤 Creating admin user via Auth API...');
    const { data: adminUser, error: adminError } = await supabase.auth.admin.createUser({
      email: 'admin@voormanapp.demo',
      password: 'Demo123456!',
      email_confirm: true,
      user_metadata: {
        full_name: 'Admin Demo User'
      }
    });

    if (adminError) {
      console.error('❌ Error creating admin user:', adminError.message);
      throw adminError;
    }

    console.log('✅ Admin user created:', adminUser.user.id);

    // Create profile and roles for admin
    await dbClient.query(`
      INSERT INTO public.profiles (id, email, full_name)
      VALUES ($1, $2, $3)
      ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;
    `, [adminUser.user.id, 'admin@voormanapp.demo', 'Admin Demo User']);

    await dbClient.query(`
      INSERT INTO public.user_roles (user_id, role) VALUES
        ($1, 'ADMIN'),
        ($1, 'OFFICE'),
        ($1, 'FOREMAN'),
        ($1, 'CLIENT')
      ON CONFLICT (user_id, role) DO NOTHING;
    `, [adminUser.user.id]);

    // Update staff record with correct user_id
    await dbClient.query(`
      UPDATE public.staff
      SET user_id = $1
      WHERE id = '88888888-8888-8888-8888-888888888881';
    `, [adminUser.user.id]);

    console.log('✅ Admin profile and roles created');

    // Step 3: Create client user via Supabase Auth Admin API
    console.log('\n👤 Creating client user via Auth API...');
    const { data: clientUser, error: clientError } = await supabase.auth.admin.createUser({
      email: 'client@voormanapp.demo',
      password: 'Demo123456!',
      email_confirm: true,
      user_metadata: {
        full_name: 'Demo Client User'
      }
    });

    if (clientError) {
      console.error('❌ Error creating client user:', clientError.message);
      throw clientError;
    }

    console.log('✅ Client user created:', clientUser.user.id);

    // Create profile and roles for client
    await dbClient.query(`
      INSERT INTO public.profiles (id, email, full_name)
      VALUES ($1, $2, $3)
      ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;
    `, [clientUser.user.id, 'client@voormanapp.demo', 'Demo Client User']);

    await dbClient.query(`
      INSERT INTO public.user_roles (user_id, role)
      VALUES ($1, 'CLIENT')
      ON CONFLICT (user_id, role) DO NOTHING;
    `, [clientUser.user.id]);

    // Create/update client portal user
    await dbClient.query(`
      INSERT INTO public.client_portal_users (id, email, full_name, company_name, is_active)
      VALUES ($1, $2, $3, $4, true)
      ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;
    `, [clientUser.user.id, 'client@voormanapp.demo', 'Demo Client User', 'Demo Bouwbedrijf BV']);

    // Update client access
    await dbClient.query(`
      UPDATE public.client_access
      SET user_id = $1
      WHERE user_id = '22222222-2222-2222-2222-222222222222';
    `, [clientUser.user.id]);

    await dbClient.query(`
      UPDATE public.user_client_access
      SET user_id = $1
      WHERE user_id = '22222222-2222-2222-2222-222222222222';
    `, [clientUser.user.id]);

    console.log('✅ Client profile and roles created');

    console.log('\n' + '='.repeat(60));
    console.log('🎉 AUTH USERS FIXED!');
    console.log('='.repeat(60));
    console.log('\n📋 Login Credentials:\n');
    console.log('Admin User (All Portals):');
    console.log('  Email: admin@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log(`  User ID: ${adminUser.user.id}`);
    console.log('  Access: Foreman, Office, Client Portal\n');
    console.log('Client User (Client Portal Only):');
    console.log('  Email: client@voormanapp.demo');
    console.log('  Password: Demo123456!');
    console.log(`  User ID: ${clientUser.user.id}`);
    console.log('  Access: Client Portal only\n');
    console.log('🌐 Login URL: http://localhost:8082/auth');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await dbClient.end();
  }
}

fixAuthUsers();
