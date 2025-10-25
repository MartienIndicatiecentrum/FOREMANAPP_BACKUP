import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugApprovedWorkOrders() {
  console.log('🔍 Debugging approved work orders issue...\n');

  try {
    // 1. Check all work orders
    console.log('1. Checking all work orders:');
    const { data: allWorkOrders, error: allError } = await supabase
      .from('work_orders')
      .select('id, work_order_number, status, client_id, created_at')
      .order('created_at', { ascending: false });

    if (allError) {
      console.error('❌ Error fetching all work orders:', allError);
      return;
    }

    console.log(`   Found ${allWorkOrders?.length || 0} total work orders`);
    if (allWorkOrders && allWorkOrders.length > 0) {
      const statusCounts = allWorkOrders.reduce((acc, wo) => {
        acc[wo.status] = (acc[wo.status] || 0) + 1;
        return acc;
      }, {});
      console.log('   Status breakdown:', statusCounts);
    }

    // 2. Check specifically for APPROVED work orders
    console.log('\n2. Checking APPROVED work orders:');
    const { data: approvedWorkOrders, error: approvedError } = await supabase
      .from('work_orders')
      .select('id, work_order_number, status, client_id, approved_at, created_at')
      .eq('status', 'APPROVED')
      .order('approved_at', { ascending: false });

    if (approvedError) {
      console.error('❌ Error fetching approved work orders:', approvedError);
      return;
    }

    console.log(`   Found ${approvedWorkOrders?.length || 0} approved work orders`);
    if (approvedWorkOrders && approvedWorkOrders.length > 0) {
      console.log('   Approved work orders:');
      approvedWorkOrders.forEach(wo => {
        console.log(`   - ${wo.work_order_number} (Client: ${wo.client_id}, Approved: ${wo.approved_at})`);
      });
    }

    // 3. Check user_client_access table
    console.log('\n3. Checking user_client_access table:');
    const { data: userAccess, error: accessError } = await supabase
      .from('user_client_access')
      .select('user_id, client_id, can_approve, can_reject, can_view_history, clients(name)')
      .limit(10);

    if (accessError) {
      console.error('❌ Error fetching user_client_access:', accessError);
    } else {
      console.log(`   Found ${userAccess?.length || 0} user_client_access records`);
      if (userAccess && userAccess.length > 0) {
        userAccess.forEach(access => {
          console.log(`   - User ${access.user_id} has access to client ${access.client_id} (${access.clients?.name || 'Unknown'})`);
          console.log(`     Permissions: approve=${access.can_approve}, reject=${access.can_reject}, view_history=${access.can_view_history}`);
        });
      } else {
        console.log('   ⚠️  No user_client_access records found - this is likely the problem!');
      }
    }

    // 4. Check if there are any work orders for accessible clients
    if (userAccess && userAccess.length > 0) {
      const accessibleClientIds = userAccess.map(access => access.client_id);
      console.log('\n4. Checking work orders for accessible clients:');
      
      const { data: accessibleWorkOrders, error: accessibleError } = await supabase
        .from('work_orders')
        .select('id, work_order_number, status, client_id, created_at')
        .in('client_id', accessibleClientIds)
        .order('created_at', { ascending: false });

      if (accessibleError) {
        console.error('❌ Error fetching accessible work orders:', accessibleError);
      } else {
        console.log(`   Found ${accessibleWorkOrders?.length || 0} work orders for accessible clients`);
        if (accessibleWorkOrders && accessibleWorkOrders.length > 0) {
          const statusCounts = accessibleWorkOrders.reduce((acc, wo) => {
            acc[wo.status] = (acc[wo.status] || 0) + 1;
            return acc;
          }, {});
          console.log('   Status breakdown for accessible clients:', statusCounts);
        }
      }

      // 5. Check specifically for APPROVED work orders for accessible clients
      console.log('\n5. Checking APPROVED work orders for accessible clients:');
      const { data: accessibleApprovedWorkOrders, error: accessibleApprovedError } = await supabase
        .from('work_orders')
        .select('id, work_order_number, status, client_id, approved_at, created_at')
        .in('client_id', accessibleClientIds)
        .eq('status', 'APPROVED')
        .order('approved_at', { ascending: false });

      if (accessibleApprovedError) {
        console.error('❌ Error fetching accessible approved work orders:', accessibleApprovedError);
      } else {
        console.log(`   Found ${accessibleApprovedWorkOrders?.length || 0} approved work orders for accessible clients`);
        if (accessibleApprovedWorkOrders && accessibleApprovedWorkOrders.length > 0) {
          accessibleApprovedWorkOrders.forEach(wo => {
            console.log(`   - ${wo.work_order_number} (Client: ${wo.client_id}, Approved: ${wo.approved_at})`);
          });
        } else {
          console.log('   ⚠️  No approved work orders found for accessible clients');
        }
      }
    }

    // 6. Check clients table
    console.log('\n6. Checking clients table:');
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('id, name, active')
      .limit(10);

    if (clientsError) {
      console.error('❌ Error fetching clients:', clientsError);
    } else {
      console.log(`   Found ${clients?.length || 0} clients`);
      if (clients && clients.length > 0) {
        clients.forEach(client => {
          console.log(`   - ${client.name} (${client.id}) - Active: ${client.active}`);
        });
      }
    }

    // 7. Summary and recommendations
    console.log('\n7. Summary and recommendations:');
    if (!userAccess || userAccess.length === 0) {
      console.log('   ❌ PROBLEM: No user_client_access records found');
      console.log('   💡 SOLUTION: Create user_client_access records to link users to clients');
    } else if (!approvedWorkOrders || approvedWorkOrders.length === 0) {
      console.log('   ❌ PROBLEM: No approved work orders found in database');
      console.log('   💡 SOLUTION: Create test approved work orders or approve existing ones');
    } else if (!accessibleApprovedWorkOrders || accessibleApprovedWorkOrders.length === 0) {
      console.log('   ❌ PROBLEM: No approved work orders for accessible clients');
      console.log('   💡 SOLUTION: Create approved work orders for clients that users have access to');
    } else {
      console.log('   ✅ Data looks good - the issue might be in the frontend code');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the debug
debugApprovedWorkOrders();
