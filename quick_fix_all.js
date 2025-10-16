// Quick fix: Test if we can read functions with current user permissions
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwNzk1MjcsImV4cCI6MjA3NTY1NTUyN30.oJOCAN426sHfoE7JJXpyIHuJ2Aw0keHX1z6UpqiKLeM';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testAccess() {
  console.log('Testing read access with anon key (like the browser)...\n');

  const { data, error } = await supabase
    .from('functions')
    .select('*')
    .order('label');

  if (error) {
    console.error('❌ ERROR - This is why the dropdown is empty!');
    console.error('Error:', error);
    console.log('\nThe problem is RLS (Row Level Security) is blocking read access.');
    console.log('\n🔧 SOLUTION:');
    console.log('1. Go to Supabase Dashboard SQL Editor');
    console.log('2. Copy and run the content of: fix_functions_rls.sql');
    console.log('3. This will allow authenticated users to read functions');
    return false;
  }

  if (data && data.length > 0) {
    console.log(`✅ Success! Found ${data.length} functions:\n`);
    data.forEach((f, i) => {
      console.log(`${i + 1}. ${f.label}`);
    });
    console.log('\n✅ The functions ARE accessible!');
    console.log('If the dropdown is still empty, check the browser console for errors.');
    return true;
  }

  console.log('⚠️  No functions found, but no error either.');
  console.log('The table might be empty.');
  return false;
}

testAccess();
