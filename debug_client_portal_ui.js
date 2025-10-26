import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function debugClientPortalUI() {
  console.log('🔍 Debugging Client Portal UI...\n');
  
  try {
    // Step 1: Login as client user
    console.log('Step 1: Logging in...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@voormanapp.demo',
      password: 'TestPassword123!'
    });
    
    if (authError) {
      console.error('❌ Login failed:', authError.message);
      return;
    }
    
    console.log('✅ Logged in as:', authData.user.email);
    console.log('User ID:', authData.user.id);
    console.log('');
    
    // Step 2: Simulate the WorkOrderList component logic
    console.log('Step 2: Simulating WorkOrderList component...');
    
    // Get client access (this is what the component does)
    const { data: clientAccess, error: accessError } = await supabase
      .from('user_client_access')
      .select(`
        client_id,
        can_approve,
        can_reject,
        can_view_history
      `)
      .eq('user_id', authData.user.id);
    
    if (accessError) {
      console.error('❌ Error fetching client access:', accessError.message);
      return;
    }
    
    console.log(`✅ Client access found: ${clientAccess?.length || 0} clients`);
    
    if (!clientAccess || clientAccess.length === 0) {
      console.log('❌ No client access - user will see empty list!');
      return;
    }
    
    const clientIds = clientAccess.map(c => c.client_id);
    console.log('Client IDs:', clientIds.slice(0, 3), '...');
    console.log('');
    
    // Step 3: Try to fetch work orders with status SENT
    console.log('Step 3: Fetching SENT work orders...');
    let query = supabase
      .from('work_orders')
      .select(`
        id,
        work_order_number,
        status,
        weekly_statement_id,
        client_id,
        total_amount,
        sent_at,
        approved_at,
        rejected_at,
        created_at
      `)
      .in('client_id', clientIds);
    
    // Apply status filter for SENT (this is what the component does)
    query = query.eq('status', 'SENT');
    
    // Order by sent_at
    const { data: sentWorkOrders, error: sentError } = await query
      .order('sent_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    
    if (sentError) {
      console.error('❌ Error fetching SENT work orders:', sentError);
      console.error('Code:', sentError.code);
      console.error('Details:', sentError.details);
      console.error('Hint:', sentError.hint);
      console.error('Message:', sentError.message);
      return;
    }
    
    console.log(`✅ Found ${sentWorkOrders?.length || 0} SENT work orders`);
    
    if (sentWorkOrders && sentWorkOrders.length > 0) {
      console.log('\n📋 SENT Work Orders:');
      sentWorkOrders.forEach((wo, idx) => {
        console.log(`${idx + 1}. ${wo.work_order_number} - Sent: ${wo.sent_at || 'N/A'}`);
      });
      
      console.log('\n✅ The work orders ARE in the database and accessible!');
      console.log('If they don\'t show in UI, check:');
      console.log('1. ClientPortal component state');
      console.log('2. WorkOrderList component useEffect dependencies');
      console.log('3. Browser console for JavaScript errors');
    } else {
      console.log('\n❌ No SENT work orders found - this is the problem!');
      
      // Let's check all work orders for these clients
      console.log('\nChecking all work orders for these clients...');
      const { data: allWorkOrders } = await supabase
        .from('work_orders')
        .select('id, work_order_number, status, client_id, status')
        .in('client_id', clientIds);
      
      if (allWorkOrders && allWorkOrders.length > 0) {
        console.log(`Found ${allWorkOrders.length} work orders (not SENT):`);
        const byStatus = {};
        allWorkOrders.forEach(wo => {
          byStatus[wo.status] = (byStatus[wo.status] || 0) + 1;
        });
        Object.entries(byStatus).forEach(([status, count]) => {
          console.log(`  ${status}: ${count}`);
        });
      }
    }
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

debugClientPortalUI();

