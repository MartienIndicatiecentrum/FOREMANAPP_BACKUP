import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

console.log('🔍 Checking for work orders with similar UUIDs...\n');

const malformedURL = '5422ba36-1085-4a12-b20c-cc6375f4293d4';
const trimmedUUID = malformedURL.substring(0, 36); // Remove extra char
console.log(`Malformed UUID from URL: ${malformedURL} (${malformedURL.length} chars)`);
console.log(`Trimmed UUID: ${trimmedUUID} (${trimmedUUID.length} chars)\n`);

try {
  // Try to find by trimmed UUID
  const { data: byTrimmed, error: error1 } = await supabase
    .from('work_orders')
    .select('id, work_order_number, status')
    .eq('id', trimmedUUID)
    .maybeSingle();

  if (byTrimmed) {
    console.log('✅ Found work order by trimmed UUID:');
    console.log(`   Number: ${byTrimmed.work_order_number}`);
    console.log(`   Status: ${byTrimmed.status}`);
    console.log(`   ID: ${byTrimmed.id}\n`);
  } else {
    console.log('❌ No work order found with trimmed UUID\n');
  }

  // Check if UUID starts with that pattern
  const pattern = malformedURL.substring(0, 20);
  console.log(`🔍 Searching for work orders starting with: ${pattern}...\n`);

  const { data: allWorkOrders, error: error2 } = await supabase
    .from('work_orders')
    .select('id, work_order_number, status')
    .order('created_at', { ascending: false });

  if (error2) {
    console.error('Error fetching work orders:', error2.message);
  } else {
    const matching = allWorkOrders.filter(wo =>
      wo.id.toString().startsWith(pattern.substring(0, 8))
    );

    if (matching.length > 0) {
      console.log(`Found ${matching.length} work order(s) with similar UUID prefix:\n`);
      matching.forEach(wo => {
        console.log(`   ${wo.work_order_number}: ${wo.id}`);
      });
    } else {
      console.log('No work orders found with similar UUID prefix\n');
    }
  }

  // Show the most recent APPROVED work orders
  console.log('\n🔍 Recent APPROVED work orders:\n');
  const approved = allWorkOrders
    .filter(wo => wo.status === 'APPROVED')
    .slice(0, 5);

  approved.forEach(wo => {
    console.log(`   ${wo.work_order_number}: ${wo.id}`);
  });

} catch (err) {
  console.error('❌ Exception:', err.message);
  process.exit(1);
}
