const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function testDirectAccess() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🧪 Testing direct access to client portal data...');
  
  // Test 1: Try to read client_portal_users directly
  console.log('\n1️⃣ Testing client_portal_users access...');
  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('email', 'test-client@example.com');
  
  if (portalError) {
    console.error('❌ Portal users error:', portalError.message);
  } else {
    console.log('✅ Portal users:', portalUsers);
  }
  
  // Test 2: Try to read client_access directly
  console.log('\n2️⃣ Testing client_access access...');
  const { data: clientAccess, error: accessError } = await supabase
    .from('client_access')
    .select('*')
    .eq('user_id', '4a076177-bcea-4c8a-860e-0be260a0bb21');
  
  if (accessError) {
    console.error('❌ Client access error:', accessError.message);
  } else {
    console.log('✅ Client access:', clientAccess);
  }
  
  // Test 3: Try to read clients directly
  console.log('\n3️⃣ Testing clients access...');
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('*')
    .eq('id', '3f04ce68-dcf8-42be-8539-fd743c9192ad');
  
  if (clientsError) {
    console.error('❌ Clients error:', clientsError.message);
  } else {
    console.log('✅ Clients:', clients);
  }
}

testDirectAccess().catch(console.error);


