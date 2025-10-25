const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function checkClients() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('Checking available clients...');
  
  const { data: clients, error: clientError } = await supabase
    .from('clients')
    .select('id, name');
  
  if (clientError) {
    console.error('Error fetching clients:', clientError);
  } else {
    console.log('Available clients:', clients);
    
    if (clients && clients.length > 0) {
      // Add client access to first client
      const userId = '4a076177-bcea-4c8a-860e-0be260a0bb21';
      const { error: accessError } = await supabase
        .from('client_access')
        .insert({
          user_id: userId,
          client_id: clients[0].id,
          access_level: 'READ',
        });
      
      if (accessError) {
        console.error('Error creating client access:', accessError);
      } else {
        console.log('✅ Client access added to:', clients[0].name);
      }
    }
  }
}

checkClients();


