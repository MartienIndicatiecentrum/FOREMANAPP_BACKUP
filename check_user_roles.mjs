#!/usr/bin/env node

/**
 * Check User Roles Script
 * Identifies test users and their assigned roles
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

async function checkUserRoles() {
  console.log('🔍 Checking user roles in database...\n');

  try {
    // Get all profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, created_at')
      .order('created_at', { ascending: false });

    if (profilesError) throw profilesError;

    console.log(`📋 Found ${profiles.length} user(s) in profiles table:\n`);

    // For each profile, get their roles
    for (const profile of profiles) {
      console.log(`👤 User: ${profile.email}`);
      console.log(`   Name: ${profile.full_name || 'Not set'}`);
      console.log(`   ID: ${profile.id}`);

      // Get user roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', profile.id);

      if (rolesError) {
        console.log(`   ⚠️  Error fetching roles: ${rolesError.message}`);
      } else if (roles && roles.length > 0) {
        console.log(`   Roles: ${roles.map(r => r.role).join(', ')}`);
      } else {
        console.log(`   ⚠️  No roles assigned!`);
      }

      // Check client access
      const { data: clientAccess, error: clientError } = await supabase
        .from('client_access')
        .select('client_id, access_level')
        .eq('user_id', profile.id);

      if (!clientError && clientAccess && clientAccess.length > 0) {
        console.log(`   Client Access: ${clientAccess.length} client(s)`);
      }

      console.log('');
    }

    // Summary
    console.log('\n📊 Summary:');
    const { data: roleCounts } = await supabase
      .from('user_roles')
      .select('role');

    if (roleCounts) {
      const roleBreakdown = roleCounts.reduce((acc, { role }) => {
        acc[role] = (acc[role] || 0) + 1;
        return acc;
      }, {});

      console.log('Role breakdown:');
      Object.entries(roleBreakdown).forEach(([role, count]) => {
        console.log(`   ${role}: ${count} user(s)`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkUserRoles();
