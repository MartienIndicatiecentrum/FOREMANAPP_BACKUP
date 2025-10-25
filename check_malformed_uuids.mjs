import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

console.log('🔍 Checking for malformed UUIDs in work_orders table...\n');

try {
  // Fetch all work orders
  const { data: workOrders, error } = await supabase
    .from('work_orders')
    .select('id, work_order_number, status, weekly_statement_id')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('❌ Error fetching work orders:', error.message);
    process.exit(1);
  }

  console.log(`Found ${workOrders.length} work orders\n`);

  // Check each UUID for correct format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const malformed = [];

  workOrders.forEach(wo => {
    const uuidStr = wo.id.toString();
    const length = uuidStr.length;
    const isValid = uuidRegex.test(uuidStr);

    if (!isValid || length !== 36) {
      malformed.push({
        id: uuidStr,
        work_order_number: wo.work_order_number,
        status: wo.status,
        weekly_statement_id: wo.weekly_statement_id,
        length: length,
        issue: !isValid ? 'Invalid format' : `Wrong length (${length} instead of 36)`
      });
    }
  });

  if (malformed.length > 0) {
    console.log(`❌ Found ${malformed.length} malformed UUID(s):\n`);
    malformed.forEach((wo, i) => {
      console.log(`${i + 1}. ${wo.work_order_number} (${wo.status})`);
      console.log(`   ID: "${wo.id}"`);
      console.log(`   Length: ${wo.length} chars`);
      console.log(`   Issue: ${wo.issue}`);
      console.log(`   Weekly Statement ID: ${wo.weekly_statement_id}`);

      // Suggest fix
      if (wo.length === 37) {
        const correctedId = wo.id.substring(0, 36);
        console.log(`   ✅ Suggested fix: Trim to "${correctedId}"`);
      }
      console.log('');
    });
  } else {
    console.log('✅ All UUIDs are correctly formatted!\n');
  }

  // Check specifically for the UUID from the error
  const problematicUUID = '5422ba36-1085-4a12-b20c-cc6375f4293d4';
  console.log(`\n🔍 Checking for problematic UUID from error: ${problematicUUID}`);
  const foundProblematic = workOrders.find(wo => wo.id.toString() === problematicUUID);

  if (foundProblematic) {
    console.log(`⚠️ Found the problematic UUID!`);
    console.log(`   Work Order: ${foundProblematic.work_order_number}`);
    console.log(`   Status: ${foundProblematic.status}`);
  } else {
    console.log(`ℹ️ Did not find exact match. UUID might be stored differently.`);
  }

  console.log('\n═══════════════════════════════════════════════\n');
  console.log('Summary:');
  console.log(`Total work orders: ${workOrders.length}`);
  console.log(`Malformed UUIDs: ${malformed.length}`);
  console.log(`Valid UUIDs: ${workOrders.length - malformed.length}`);

} catch (err) {
  console.error('❌ Exception:', err.message);
  process.exit(1);
}
