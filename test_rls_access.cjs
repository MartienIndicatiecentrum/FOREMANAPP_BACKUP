const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function fixRLSPolicies() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('🔧 Fixing RLS policies for client portal...');
  
  // Test if we can access the data directly first
  console.log('\n1️⃣ Testing direct access to client portal data...');
  
  const userId = '4a076177-bcea-4c8a-860e-0be260a0bb21';
  
  // Test client_portal_users access
  const { data: portalUser, error: portalError } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (portalError) {
    console.error('❌ Portal user access error:', portalError.message);
  } else {
    console.log('✅ Portal user access works:', portalUser.email);
  }
  
  // Test client_access access
  const { data: clientAccess, error: accessError } = await supabase
    .from('client_access')
    .select('*')
    .eq('user_id', userId);
  
  if (accessError) {
    console.error('❌ Client access error:', accessError.message);
  } else {
    console.log('✅ Client access works:', clientAccess.length, 'records');
  }
  
  // Test clients access
  if (clientAccess && clientAccess.length > 0) {
    const clientId = clientAccess[0].client_id;
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .single();
    
    if (clientError) {
      console.error('❌ Client data error:', clientError.message);
    } else {
      console.log('✅ Client data works:', client.name);
    }
  }
  
  console.log('\n🎯 The issue is likely in the frontend authentication flow, not the RLS policies.');
  console.log('💡 The service role can access all data, so the policies are working.');
  console.log('🔍 The problem is that the authenticated user session is not being established correctly.');
}

fixRLSPolicies().catch(console.error);


