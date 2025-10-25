const { createClient } = require('@supabase/supabase-js');

// Supabase configuratie met service role key
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableStructure() {
  console.log('🔍 Checking table structure...');

  try {
    // Check client_portal_users table structure
    console.log('📋 Checking client_portal_users table...');
    const { data: portalUsers, error: portalError } = await supabase
      .from('client_portal_users')
      .select('*')
      .limit(1);

    if (portalError) {
      console.error('❌ Portal users error:', portalError);
    } else {
      console.log('✅ Portal users structure:', portalUsers);
    }

    // Check what columns exist by trying different selects
    console.log('🔍 Testing specific column selects...');
    
    const testColumns = [
      'id, email, full_name',
      'id, email, full_name, phone',
      'id, email, full_name, phone, job_title',
      'id, email, full_name, phone, job_title, is_active',
      'id, email, full_name, phone, job_title, is_active, email_verified'
    ];

    for (const columns of testColumns) {
      try {
        const { data, error } = await supabase
          .from('client_portal_users')
          .select(columns)
          .limit(1);
        
        if (error) {
          console.log(`❌ Columns "${columns}":`, error.message);
        } else {
          console.log(`✅ Columns "${columns}":`, data);
        }
      } catch (err) {
        console.log(`💥 Columns "${columns}":`, err.message);
      }
    }

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Voer het script uit
checkTableStructure();


