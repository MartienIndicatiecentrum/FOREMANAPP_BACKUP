import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

console.log('🔍 Finding work order ID for WO-2025-0007...\n');

try {
  const { data, error } = await supabase
    .from('work_orders')
    .select('id, work_order_number, status, approved_at')
    .eq('work_order_number', 'WO-2025-0007')
    .single();

  if (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }

  console.log('✅ Found work order:');
  console.log(`   Number: ${data.work_order_number}`);
  console.log(`   Status: ${data.status}`);
  console.log(`   ID: ${data.id}`);
  console.log(`   ID Length: ${data.id.length} chars`);
  console.log(`   Approved: ${data.approved_at || 'Not approved'}`);
  console.log('');
  console.log(`✅ Correct invoice send URL:`);
  console.log(`   http://localhost:8080/invoice-send/${data.id}`);

} catch (err) {
  console.error('❌ Exception:', err.message);
  process.exit(1);
}
