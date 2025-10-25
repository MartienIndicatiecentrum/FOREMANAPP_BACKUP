#!/usr/bin/env node

/**
 * Add CLIENT Role to Test Users
 * Ensures test users can access the client portal
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function addClientRole() {
  console.log('🔧 Adding CLIENT role to admin test user...\n');

  try {
    // Find admin.test user
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('email', 'admin.test@voormanapp.nl')
      .single();

    if (profileError) {
      console.log('❌ User not found, trying admin@voormanapp.demo instead...');

      // Try the other admin user
      const { data: altProfile, error: altError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('email', 'admin@voormanapp.demo')
        .single();

      if (altError) throw new Error('No admin users found!');

      return await processUser(altProfile);
    }

    return await processUser(profile);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

async function processUser(profile) {
  console.log(`👤 User: ${profile.email}`);
  console.log(`   Name: ${profile.full_name || 'Not set'}`);
  console.log(`   ID: ${profile.id}\n`);

  // Check if CLIENT role already exists
  const { data: existingRole, error: checkError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', profile.id)
    .eq('role', 'CLIENT')
    .maybeSingle();

  if (checkError) throw checkError;

  if (existingRole) {
    console.log('✅ CLIENT role already exists for this user!');
    return;
  }

  // Add CLIENT role
  console.log('➕ Adding CLIENT role...');
  const { error: insertError } = await supabase
    .from('user_roles')
    .insert({
      user_id: profile.id,
      role: 'CLIENT'
    });

  if (insertError) throw insertError;

  console.log('✅ CLIENT role added successfully!');

  // Verify
  const { data: allRoles, error: verifyError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', profile.id);

  if (verifyError) throw verifyError;

  console.log(`\n📋 Current roles for ${profile.email}:`);
  allRoles.forEach(r => console.log(`   ✓ ${r.role}`));

  // Check if user has client_access
  const { data: clientAccess, error: accessError } = await supabase
    .from('client_access')
    .select('client_id')
    .eq('user_id', profile.id);

  if (!accessError && clientAccess) {
    console.log(`\n🏢 Client access: ${clientAccess.length} client(s)`);

    if (clientAccess.length === 0) {
      console.log('\n⚠️  Warning: User has CLIENT role but no client_access entries!');
      console.log('   They will see "Geen toegang tot klanten" in the portal.');
      console.log('   You may need to add entries to client_access table.');
    }
  }
}

addClientRole();
