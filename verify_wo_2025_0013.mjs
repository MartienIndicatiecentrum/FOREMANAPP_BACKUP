/**
 * Read-Only Verification Script for WO-2025-0013
 *
 * This script only performs SELECT queries - NO modifications to database
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

console.log('\n🔍 VERIFICATIE: WO-2025-0013 Database Status\n');
console.log('='.repeat(70));

async function verifyWorkOrder() {
  try {
    // Step 1: Check if WO-2025-0013 exists
    console.log('\n📋 STEP 1: Checking if WO-2025-0013 exists...');
    const { data: workOrder, error: woError } = await supabase
      .from('work_orders')
      .select('*')
      .eq('work_order_number', 'WO-2025-0013')
      .maybeSingle();

    if (woError) {
      console.error('❌ Error querying work_orders:', woError.message);
      return;
    }

    if (!workOrder) {
      console.log('❌ WO-2025-0013 NOT FOUND in database');

      // Show recent work orders for context
      console.log('\n📊 Showing 10 most recent work orders:');
      const { data: recentWOs, error: recentError } = await supabase
        .from('work_orders')
        .select('work_order_number, status, created_at, invoice_sent_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (recentError) {
        console.error('Error fetching recent work orders:', recentError.message);
      } else {
        console.table(recentWOs);
      }

      return;
    }

    console.log('✅ WO-2025-0013 FOUND!\n');
    console.log('Work Order Details:');
    console.log('-'.repeat(70));
    console.log(`ID:                    ${workOrder.id}`);
    console.log(`Work Order Number:     ${workOrder.work_order_number}`);
    console.log(`Status:                ${workOrder.status}`);
    console.log(`Client ID:             ${workOrder.client_id}`);
    console.log(`Created At:            ${workOrder.created_at}`);
    console.log(`Sent At:               ${workOrder.sent_at || 'NULL'}`);
    console.log(`Approved At:           ${workOrder.approved_at || 'NULL'}`);
    console.log(`Invoice Sent At:       ${workOrder.invoice_sent_at || 'NULL'}`);
    console.log(`Invoice Sent To:       ${workOrder.invoice_sent_to_email || 'NULL'}`);
    console.log(`Invoice Number:        ${workOrder.invoice_number || 'NULL'}`);
    console.log('-'.repeat(70));

    // Step 2: Analyze status
    console.log('\n🔍 STEP 2: Status Analysis');
    console.log('-'.repeat(70));

    if (workOrder.status === 'INVOICED') {
      console.log('✅ Status is INVOICED - SHOULD appear in "Verzonden" tab');
    } else {
      console.log(`⚠️  Status is ${workOrder.status} - will NOT appear in "Verzonden" tab`);
      console.log('   Expected: INVOICED');
      console.log('   Actual:   ' + workOrder.status);
    }

    if (workOrder.invoice_sent_at) {
      console.log(`✅ Invoice sent timestamp: ${workOrder.invoice_sent_at}`);
    } else {
      console.log('❌ Invoice sent timestamp is NULL');
    }

    if (workOrder.invoice_sent_to_email) {
      console.log(`✅ Invoice sent to: ${workOrder.invoice_sent_to_email}`);
    } else {
      console.log('❌ Invoice email is NULL');
    }

    if (workOrder.invoice_number) {
      console.log(`✅ Invoice number: ${workOrder.invoice_number}`);
    } else {
      console.log('❌ Invoice number is NULL');
    }

    // Step 3: Check client access
    console.log('\n🔍 STEP 3: Checking Client Access');
    console.log('-'.repeat(70));

    const { data: clientAccess, error: accessError } = await supabase
      .from('client_access')
      .select('user_id, access_level, created_at')
      .eq('client_id', workOrder.client_id);

    if (accessError) {
      console.error('❌ Error checking client_access:', accessError.message);
    } else {
      console.log(`Found ${clientAccess?.length || 0} users with access to client ${workOrder.client_id}:`);
      if (clientAccess && clientAccess.length > 0) {
        console.table(clientAccess);
      } else {
        console.log('⚠️  No users have access to this client!');
      }
    }

    // Step 4: Check admin user access
    console.log('\n🔍 STEP 4: Checking admin@voormanapp.demo access');
    console.log('-'.repeat(70));

    const { data: adminUser, error: adminError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('email', 'admin@voormanapp.demo')
      .maybeSingle();

    if (adminError) {
      console.error('❌ Error finding admin user:', adminError.message);
    } else if (!adminUser) {
      console.log('❌ admin@voormanapp.demo user NOT FOUND');
    } else {
      console.log(`✅ Admin user found: ${adminUser.email} (${adminUser.id})`);

      // Check if admin has access to this client
      const { data: adminClientAccess, error: adminAccessError } = await supabase
        .from('client_access')
        .select('*')
        .eq('user_id', adminUser.id)
        .eq('client_id', workOrder.client_id)
        .maybeSingle();

      if (adminAccessError) {
        console.error('❌ Error checking admin client access:', adminAccessError.message);
      } else if (!adminClientAccess) {
        console.log('⚠️  Admin does NOT have client_access for this work order\'s client!');
        console.log(`   Client ID: ${workOrder.client_id}`);
      } else {
        console.log('✅ Admin HAS access to this client');
        console.log(`   Access Level: ${adminClientAccess.access_level}`);
      }
    }

    // Step 5: Check RLS policies
    console.log('\n🔍 STEP 5: Testing RLS Query (as admin user would see it)');
    console.log('-'.repeat(70));

    if (adminUser) {
      // Get admin's accessible client IDs
      const { data: adminClients, error: clientsError } = await supabase
        .from('client_access')
        .select('client_id')
        .eq('user_id', adminUser.id);

      if (clientsError) {
        console.error('❌ Error getting admin clients:', clientsError.message);
      } else {
        const clientIds = adminClients?.map(c => c.client_id) || [];
        console.log(`Admin has access to ${clientIds.length} clients:`, clientIds);

        // Try the same query that WorkOrderList.tsx uses
        const { data: rlsQuery, error: rlsError } = await supabase
          .from('work_orders')
          .select('id, work_order_number, status')
          .in('client_id', clientIds)
          .eq('status', 'INVOICED');

        if (rlsError) {
          console.error('❌ RLS Query error:', rlsError.message);
        } else {
          console.log(`✅ RLS Query succeeded, found ${rlsQuery?.length || 0} INVOICED work orders`);
          if (rlsQuery && rlsQuery.length > 0) {
            console.table(rlsQuery);

            // Check if WO-2025-0013 is in results
            const foundWO = rlsQuery.find(wo => wo.work_order_number === 'WO-2025-0013');
            if (foundWO) {
              console.log('✅ WO-2025-0013 IS included in RLS filtered results');
            } else {
              console.log('❌ WO-2025-0013 is NOT in RLS filtered results');
            }
          }
        }
      }
    }

    // Step 6: Summary
    console.log('\n📊 SUMMARY');
    console.log('='.repeat(70));

    const issues = [];

    if (workOrder.status !== 'INVOICED') {
      issues.push(`Status is ${workOrder.status} instead of INVOICED`);
    }
    if (!workOrder.invoice_sent_at) {
      issues.push('invoice_sent_at is NULL');
    }
    if (!workOrder.invoice_sent_to_email) {
      issues.push('invoice_sent_to_email is NULL');
    }
    if (!workOrder.invoice_number) {
      issues.push('invoice_number is NULL');
    }

    if (issues.length === 0) {
      console.log('✅ No issues found - work order should be visible in "Verzonden" tab');
      console.log('   Problem might be with frontend query or client access');
    } else {
      console.log('⚠️  Issues found:');
      issues.forEach((issue, idx) => {
        console.log(`   ${idx + 1}. ${issue}`);
      });
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error);
  }
}

// Run verification
verifyWorkOrder().then(() => {
  console.log('\n' + '='.repeat(70));
  console.log('Verification complete\n');
});
