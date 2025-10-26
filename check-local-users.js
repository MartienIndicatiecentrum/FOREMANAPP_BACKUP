import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:55421';
const SUPABASE_SERVICE_KEY = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz';

console.log('🔍 Checking users in local Supabase...');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkLocalUsers() {
  try {
    // Check auth.users table
    console.log('👥 Checking auth.users...');
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Error fetching auth users:', authError.message);
      return;
    }
    
    console.log('📊 Found', authUsers.users.length, 'users in local auth.users:');
    authUsers.users.forEach((user, index) => {
      console.log(`${index + 1}. Email: ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Created: ${user.created_at}`);
      console.log(`   Confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`);
      console.log('---');
    });
    
    // Check profiles table
    console.log('👤 Checking profiles table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*');
    
    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError.message);
    } else {
      console.log('📊 Found', profiles.length, 'profiles:');
      profiles.forEach((profile, index) => {
        console.log(`${index + 1}. ID: ${profile.id}`);
        console.log(`   Full Name: ${profile.full_name || 'N/A'}`);
        console.log(`   Created: ${profile.created_at}`);
        console.log('---');
      });
    }
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

checkLocalUsers();



