import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function checkAndFixClientPortalUsers() {
  const userId = 'f58e0a05-6060-48d8-be02-a0bc4131c263';

  console.log('🔍 Checking client_portal_users table...');

  // Check if table exists and has data
  const { data: existingRecord, error: checkError } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('id', userId)
    .single();

  if (checkError) {
    console.log('⚠️ Error or no record:', checkError.message);
  } else if (existingRecord) {
    console.log('✅ Record exists:', existingRecord);
    return;
  }

  console.log('📝 Creating client_portal_users record...');

  // Create the record
  const { error: insertError } = await supabase
    .from('client_portal_users')
    .upsert({
      id: userId,
      email: 'admin@voormanapp.demo',
      full_name: 'Admin User',
      company_name: 'Test Klant BV',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

  if (insertError) {
    console.error('❌ Error creating record:', insertError);
    process.exit(1);
  }

  console.log('✅ client_portal_users record created!');

  // Verify
  const { data: verification } = await supabase
    .from('client_portal_users')
    .select('*')
    .eq('id', userId)
    .single();

  console.log('✅ Verification:', verification);
}

checkAndFixClientPortalUsers().catch(console.error);
