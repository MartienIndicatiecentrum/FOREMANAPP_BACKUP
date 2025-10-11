// Fix timesheet foreman_ids
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixTimesheets() {
  console.log('🔧 Fixing timesheet foreman_ids...\n');

  const wrongForemanId = 'e4ad039f-3440-4745-853b-0e690c7e0c4b';
  const correctForemanId = 'e4ad039f-3440-4745-853b-06e95e686f1d';

  // Get affected timesheets
  const { data: wrongTimesheets, error: fetchError } = await supabase
    .from('timesheets')
    .select('id, date, status')
    .eq('foreman_id', wrongForemanId);

  if (fetchError) {
    console.error('❌ Error fetching timesheets:', fetchError);
    return;
  }

  console.log(`Found ${wrongTimesheets?.length || 0} timesheets with wrong foreman_id\n`);

  if (wrongTimesheets && wrongTimesheets.length > 0) {
    // Update all at once
    const { data: updated, error: updateError } = await supabase
      .from('timesheets')
      .update({ foreman_id: correctForemanId })
      .eq('foreman_id', wrongForemanId)
      .select();

    if (updateError) {
      console.error('❌ Error updating timesheets:', updateError);
      return;
    }

    console.log(`✅ Successfully updated ${updated?.length || 0} timesheets`);
    updated?.forEach((ts, i) => {
      console.log(`   ${i + 1}. ${ts.date} | Status: ${ts.status}`);
    });
  } else {
    console.log('✅ No timesheets need fixing');
  }

  console.log('\n🔍 Verifying fix...');

  // Verify the fix
  const { data: verifyTimesheets } = await supabase
    .from('timesheets')
    .select('id, date, status, foreman_id')
    .eq('foreman_id', correctForemanId);

  console.log(`\n📋 Timesheets now with correct foreman_id: ${verifyTimesheets?.length || 0}`);
}

fixTimesheets().catch(console.error);
