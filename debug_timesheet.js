// Debug script to check timesheet visibility issue
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwNzk1MjcsImV4cCI6MjA3NTY1NTUyN30.oJOCAN426sHfoE7JJXpyIHuJ2Aw0keHX1z6UpqiKLeM';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugTimesheets() {
  console.log('🔍 Checking timesheets in database...\n');

  // 1. Check all timesheets
  const { data: allTimesheets, error: tsError } = await supabase
    .from('timesheets')
    .select('id, date, status, foreman_id, location_id')
    .order('created_at', { ascending: false })
    .limit(5);

  if (tsError) {
    console.error('❌ Error fetching timesheets:', tsError);
    return;
  }

  console.log(`📋 Total timesheets found: ${allTimesheets?.length || 0}`);
  allTimesheets?.forEach((ts, idx) => {
    console.log(`   ${idx + 1}. ID: ${ts.id.substring(0, 8)}... | Date: ${ts.date} | Status: ${ts.status} | Foreman: ${ts.foreman_id?.substring(0, 8)}...`);
  });

  console.log('\n');

  // 2. Check staff records
  const { data: staffRecords, error: staffError } = await supabase
    .from('staff')
    .select('id, full_name, email, user_id, active')
    .eq('active', true);

  if (staffError) {
    console.error('❌ Error fetching staff:', staffError);
    return;
  }

  console.log(`👥 Total active staff: ${staffRecords?.length || 0}`);
  staffRecords?.forEach((staff, idx) => {
    console.log(`   ${idx + 1}. ${staff.full_name} | Email: ${staff.email} | User ID: ${staff.user_id ? staff.user_id.substring(0, 8) + '...' : 'NOT LINKED'}`);
  });

  console.log('\n');

  // 3. Check timesheet entries
  if (allTimesheets && allTimesheets.length > 0) {
    const latestTimesheetId = allTimesheets[0].id;
    const { data: entries, error: entriesError } = await supabase
      .from('timesheet_entries')
      .select('id, staff_id, function_id, hours_decimal')
      .eq('timesheet_id', latestTimesheetId);

    if (entriesError) {
      console.error('❌ Error fetching entries:', entriesError);
    } else {
      console.log(`📝 Entries for latest timesheet (${latestTimesheetId.substring(0, 8)}...): ${entries?.length || 0}`);
      entries?.forEach((entry, idx) => {
        console.log(`   ${idx + 1}. Hours: ${entry.hours_decimal} | Staff: ${entry.staff_id.substring(0, 8)}...`);
      });
    }
  }

  console.log('\n');

  // 4. Test the same query as TimesheetList
  console.log('🔍 Testing TimesheetList query...\n');

  // Get first staff record to simulate logged in user
  if (staffRecords && staffRecords.length > 0) {
    const testStaffId = staffRecords[0].id;
    console.log(`Testing with staff ID: ${testStaffId.substring(0, 8)}... (${staffRecords[0].full_name})`);

    const { data: listData, error: listError } = await supabase
      .from('timesheets')
      .select(`
        id,
        date,
        status,
        notes,
        foreman_id,
        location:locations(
          name,
          project:projects(
            name,
            client:clients(name)
          )
        ),
        timesheet_entries(
          staff:staff(full_name),
          function:functions(label),
          hours_decimal
        )
      `)
      .eq('foreman_id', testStaffId)
      .order('date', { ascending: false })
      .limit(20);

    if (listError) {
      console.error('❌ Query error:', listError);
    } else {
      console.log(`✅ Query successful! Found ${listData?.length || 0} timesheets for this foreman`);
      listData?.forEach((ts, idx) => {
        console.log(`   ${idx + 1}. ${ts.date} | Status: ${ts.status} | Entries: ${ts.timesheet_entries?.length || 0}`);
      });
    }
  }
}

debugTimesheets().catch(console.error);
