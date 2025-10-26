#!/usr/bin/env node
/**
 * Fix Client Access - Grant current user access to work order clients
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixClientAccess() {
  console.log('\n🔧 Fixing Client Access for Work Orders\n');

  try {
    // Step 1: Get all auth users
    console.log('Step 1: Fetching auth users...');
    const { data: { users }, error: usersError } = await supabase.auth.admin.listUsers();

    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message);
      return;
    }

    console.log(`✅ Found ${users.length} users\n`);

    // Step 2: Get all work orders with client_id
    console.log('Step 2: Fetching work orders...');
    const { data: workOrders, error: woError } = await supabase
      .from('work_orders')
      .select('id, work_order_number, client_id, status')
      .order('created_at', { ascending: false })
      .limit(10);

    if (woError) {
      console.error('❌ Error fetching work orders:', woError.message);
      return;
    }

    console.log(`✅ Found ${workOrders.length} recent work orders\n`);

    // Step 3: Get all clients
    console.log('Step 3: Fetching clients...');
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('id, name');

    if (clientsError) {
      console.error('❌ Error fetching clients:', clientsError.message);
      return;
    }

    console.log(`✅ Found ${clients.length} clients\n`);

    // Step 4: Check existing client access
    console.log('Step 4: Checking existing client access...');
    const { data: existingAccess, error: accessError } = await supabase
      .from('user_client_access')
      .select('user_id, client_id');

    if (accessError) {
      console.error('❌ Error fetching client access:', accessError.message);
      return;
    }

    console.log(`✅ Found ${existingAccess?.length || 0} existing access records\n`);

    // Step 5: Create access records for all users to all clients (for development)
    console.log('Step 5: Creating access records...\n');

    let created = 0;
    let skipped = 0;

    for (const user of users) {
      for (const client of clients) {
        // Check if access already exists
        const exists = existingAccess?.some(
          a => a.user_id === user.id && a.client_id === client.id
        );

        if (exists) {
          skipped++;
          continue;
        }

        // Create access record
        const { error: insertError } = await supabase
          .from('user_client_access')
          .insert({
            user_id: user.id,
            client_id: client.id,
            can_approve: true,
            can_reject: true,
            can_view_history: true,
          });

        if (insertError) {
          console.error(`❌ Failed to create access for ${user.email} → ${client.name}:`, insertError.message);
        } else {
          console.log(`✅ Created access: ${user.email} → ${client.name}`);
          created++;
        }
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Created: ${created} access records`);
    console.log(`   Skipped: ${skipped} existing records`);

    // Step 6: Verify access
    console.log('\nStep 6: Verifying access...');
    const { data: newAccess, error: verifyError } = await supabase
      .from('user_client_access')
      .select(`
        user_id,
        client_id,
        clients(name)
      `);

    if (verifyError) {
      console.error('❌ Error verifying access:', verifyError.message);
      return;
    }

    console.log(`✅ Total access records: ${newAccess.length}\n`);

    // Group by user
    const accessByUser = {};
    for (const access of newAccess) {
      const userId = access.user_id;
      if (!accessByUser[userId]) {
        accessByUser[userId] = [];
      }
      accessByUser[userId].push(access.clients.name);
    }

    console.log('Access by user:');
    for (const user of users) {
      const userAccess = accessByUser[user.id] || [];
      console.log(`   ${user.email}: ${userAccess.length} client(s)`);
      if (userAccess.length > 0 && userAccess.length <= 3) {
        userAccess.forEach(clientName => {
          console.log(`      - ${clientName}`);
        });
      }
    }

    console.log('\n✅ Client access fix complete!\n');
    console.log('🔄 Refresh your browser to see work orders in the client portal\n');

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    console.error(err);
  }
}

fixClientAccess();
