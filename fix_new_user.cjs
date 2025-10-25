const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

async function fixNewUser() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('Fixing new user...');
  
  // Get the user ID
  const { data: portalUsers, error: portalError } = await supabase
    .from('client_portal_users')
    .select('id')
    .eq('email', 'test-client@example.com')
    .single();
  
  if (portalError) {
    console.error('Error fetching portal user:', portalError);
    return;
  }
  
  const userId = portalUsers.id;
  console.log('User ID:', userId);
  
  // Add CLIENT role
  const { error: roleError } = await supabase
    .from('user_roles')
    .insert({
      user_id: userId,
      role: 'CLIENT',
    });
  
  if (roleError) {
    console.error('Error creating CLIENT role:', roleError);
  } else {
    console.log('✅ CLIENT role added successfully');
  }
  
  // Add client access (link to Amsterdam client)
  const { data: clients, error: clientError } = await supabase
    .from('clients')
    .select('id')
    .eq('name', 'Amsterdam')
    .single();
  
  if (clientError) {
    console.error('Error fetching Amsterdam client:', clientError);
  } else {
    const { error: accessError } = await supabase
      .from('client_access')
      .insert({
        user_id: userId,
        client_id: clients.id,
        access_level: 'READ',
      });
    
    if (accessError) {
      console.error('Error creating client access:', accessError);
    } else {
      console.log('✅ Client access added successfully');
    }
  }
}

fixNewUser();


