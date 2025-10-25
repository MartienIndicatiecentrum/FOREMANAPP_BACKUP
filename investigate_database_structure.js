import { createClient } from '@supabase/supabase-js';

// Supabase configuration with service role
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function investigateDatabaseStructure() {
  console.log('🔍 Investigating database structure...\n');

  try {
    // Try to get table info by querying different schemas
    console.log('1. Checking available tables in different schemas...');
    
    // Try auth schema
    try {
      const { data: authTables, error: authError } = await supabase
        .from('auth.users')
        .select('*')
        .limit(1);
      
      if (authError) {
        console.log('   Auth.users error:', authError.message);
      } else {
        console.log('   ✅ Auth.users table exists');
      }
    } catch (e) {
      console.log('   Auth.users exception:', e.message);
    }
    
    // Try public schema
    try {
      const { data: publicTables, error: publicError } = await supabase
        .from('public.users')
        .select('*')
        .limit(1);
      
      if (publicError) {
        console.log('   Public.users error:', publicError.message);
      } else {
        console.log('   ✅ Public.users table exists');
      }
    } catch (e) {
      console.log('   Public.users exception:', e.message);
    }
    
    // Check what tables exist by trying to query them
    console.log('\n2. Checking existing tables...');
    
    const tablesToCheck = [
      'users',
      'user_roles',
      'client_portal_users',
      'user_client_access',
      'clients',
      'work_orders'
    ];
    
    for (const tableName of tablesToCheck) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`   ❌ ${tableName}: ${error.message}`);
        } else {
          console.log(`   ✅ ${tableName}: exists`);
        }
      } catch (e) {
        console.log(`   ❌ ${tableName}: ${e.message}`);
      }
    }
    
    // Check foreign key constraints
    console.log('\n3. Checking foreign key constraints...');
    
    try {
      const { data: constraints, error: constraintsError } = await supabase
        .rpc('get_foreign_keys', {
          table_name: 'user_client_access'
        });
      
      if (constraintsError) {
        console.log('   Foreign key query error:', constraintsError.message);
      } else {
        console.log('   Foreign key constraints:', constraints);
      }
    } catch (e) {
      console.log('   Foreign key query exception:', e.message);
    }

    console.log('\n🎉 Database structure investigation completed!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the script
investigateDatabaseStructure();
