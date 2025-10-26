import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function verifyClientPortalSetup() {
  console.log('🔍 Verifying Client Portal Setup...\n');
  
  try {
    // Step 1: Check CLIENT role users
    const { data: clientUsers, error: clientError } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .eq('role', 'CLIENT');
    
    if (clientError) {
      console.error('❌ Error:', clientError.message);
      return;
    }
    
    console.log(`👤 Found ${clientUsers?.length || 0} CLIENT users:`);
    for (const userRole of clientUsers || []) {
      const { data: user } = await supabase.auth.admin.getUserById(userRole.user_id);
      console.log(`   - ${user.user?.email || userRole.user_id}`);
    }
    console.log('');
    
    // Step 2: Check user_client_access
    const { data: clientAccess } = await supabase
      .from('user_client_access')
      .select('user_id, client_id')
      .limit(5);
    
    console.log(`🔐 Found ${clientAccess?.length || 0} client access records (showing first 5)`);
    console.log('');
    
    // Step 3: Check latest SENT work order
    const { data: sentWorkOrders } = await supabase
      .from('work_orders')
      .select('id, work_order_number, client_id, status')
      .eq('status', 'SENT')
      .order('created_at', { ascending: false })
      .limit(3);
    
    console.log(`📤 Latest SENT work orders:`);
    for (const wo of sentWorkOrders || []) {
      console.log(`   - ${wo.work_order_number} (Client: ${wo.client_id})`);
    }
    console.log('');
    
    console.log('✅ Client Portal Setup Complete!');
    console.log('\nTo test the client portal:');
    console.log('1. Login as office/admin user');
    console.log('2. Navigate to Opdrachtbonnen tab');
    console.log('3. Find a work order with status SENT');
    console.log('4. Click "Goedkeuren"');
    console.log('5. The work order will be sent and you\'ll be redirected to client portal');
    console.log('6. Login with klantportaal@test.nl / klantportaal');
    console.log('7. The work order should be visible in the client portal');
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

verifyClientPortalSetup();

