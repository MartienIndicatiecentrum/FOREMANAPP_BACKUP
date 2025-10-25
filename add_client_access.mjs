#!/usr/bin/env node

/**
 * Add Client Access to Test User
 * Grants test user access to all existing clients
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

async function addClientAccess() {
  console.log('🔧 Adding client access to admin test user...\n');

  try {
    // Find admin.test user
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('email', 'admin.test@voormanapp.nl')
      .single();

    if (profileError) throw profileError;

    console.log(`👤 User: ${profile.email}`);
    console.log(`   ID: ${profile.id}\n`);

    // Get all clients
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('id, name, email')
      .order('name');

    if (clientsError) throw clientsError;

    console.log(`🏢 Found ${clients.length} client(s) in database\n`);

    if (clients.length === 0) {
      console.log('⚠️  No clients found in database!');
      return;
    }

    // Add access to all clients
    let added = 0;
    let skipped = 0;

    for (const client of clients) {
      // Check if access already exists
      const { data: existing, error: checkError } = await supabase
        .from('client_access')
        .select('id')
        .eq('user_id', profile.id)
        .eq('client_id', client.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        console.log(`   ⏭️  ${client.name} - access already exists`);
        skipped++;
        continue;
      }

      // Add access
      const { error: insertError } = await supabase
        .from('client_access')
        .insert({
          user_id: profile.id,
          client_id: client.id,
          access_level: 'WRITE' // Full access for testing
        });

      if (insertError) throw insertError;

      console.log(`   ✅ ${client.name} - access granted`);
      added++;
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Added: ${added} client(s)`);
    console.log(`   Skipped (already exists): ${skipped} client(s)`);
    console.log(`   Total access: ${added + skipped} client(s)`);

    console.log(`\n✅ User ${profile.email} now has access to all clients!`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

addClientAccess();
