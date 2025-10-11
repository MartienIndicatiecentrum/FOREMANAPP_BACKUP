// Check which ID is which
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkIDs() {
  // Get all staff
  const { data: allStaff } = await supabase
    .from('staff')
    .select('*');

  console.log('📋 All Staff Records:\n');
  allStaff?.forEach(s => {
    console.log(`ID: ${s.id}`);
    console.log(`   Name: ${s.full_name}`);
    console.log(`   Email: ${s.email}`);
    console.log(`   User ID: ${s.user_id || 'NULL'}`);
    console.log(`   Active: ${s.active}\n`);
  });

  // Check which is the foreman
  const foremanId = 'e4ad039f-3440-4745-853b-0e690c7e0c4b';
  const { data: foreman } = await supabase
    .from('staff')
    .select('*')
    .eq('id', foremanId)
    .single();

  console.log(`🔍 Foreman ID used in timesheets: ${foremanId}`);
  if (foreman) {
    console.log(`   This is: ${foreman.full_name} (${foreman.email})`);
    console.log(`   User ID: ${foreman.user_id || 'NULL'}`);
  } else {
    console.log('   ❌ NOT FOUND in staff table');
  }
}

checkIDs().catch(console.error);
