// Check staff records
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkData() {
  console.log('🔍 Checking database with service role...\n');

  // Check staff (with service role to bypass RLS)
  const { data: staff, error: staffError } = await supabase
    .from('staff')
    .select('*');

  console.log('👥 Staff records (all):');
  if (staffError) {
    console.error('❌ Error:', staffError);
  } else {
    console.log(`   Total: ${staff?.length || 0}`);
    staff?.forEach((s, i) => {
      console.log(`   ${i + 1}. ${s.full_name} | Email: ${s.email} | User: ${s.user_id?.substring(0, 8) || 'NULL'}... | Active: ${s.active}`);
    });
  }

  console.log('\n');

  // Check timesheets (with service role)
  const { data: timesheets, error: tsError } = await supabase
    .from('timesheets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);

  console.log('📋 Timesheets (all):');
  if (tsError) {
    console.error('❌ Error:', tsError);
  } else {
    console.log(`   Total: ${timesheets?.length || 0}`);
    timesheets?.forEach((ts, i) => {
      console.log(`   ${i + 1}. ${ts.date} | Status: ${ts.status} | Foreman: ${ts.foreman_id?.substring(0, 8)}...`);
    });
  }

  console.log('\n');

  // Check entries
  const { data: entries, error: entriesError } = await supabase
    .from('timesheet_entries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  console.log('📝 Timesheet Entries (all):');
  if (entriesError) {
    console.error('❌ Error:', entriesError);
  } else {
    console.log(`   Total: ${entries?.length || 0}`);
    entries?.forEach((e, i) => {
      console.log(`   ${i + 1}. Timesheet: ${e.timesheet_id?.substring(0, 8) || 'NULL'}... | Staff: ${e.staff_id.substring(0, 8)}... | Hours: ${e.hours_decimal}`);
    });
  }

  console.log('\n');

  // Check auth users
  const { data: authData, error: authError } = await supabase.auth.admin.listUsers();

  console.log('🔐 Auth Users:');
  if (authError) {
    console.error('❌ Error:', authError);
  } else {
    console.log(`   Total: ${authData?.users?.length || 0}`);
    authData?.users?.forEach((u, i) => {
      console.log(`   ${i + 1}. ${u.email} | ID: ${u.id.substring(0, 8)}...`);
    });
  }
}

checkData().catch(console.error);
