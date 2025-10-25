/**
 * Test Frontend Query Performance
 * Simulates the exact query that WorkOrderList.tsx runs
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

console.log('\n⚡ QUERY PERFORMANCE TEST: Simulating WorkOrderList.tsx\n');
console.log('='.repeat(70));

// Simulate admin's client access (from verification script)
const accessibleClientIds = [
  '3f04ce68-dcf8-42be-8539-fd743c9192ad',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555',
  '8743ae35-026a-4448-9d72-ebcb647c7b35',
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333'
];

async function testQuery() {
  console.log(`\n📊 Testing query with ${accessibleClientIds.length} accessible clients`);
  console.log('Filter: status = INVOICED');
  console.log('This is the EXACT query from WorkOrderList.tsx line 94-128\n');

  const startTime = Date.now();

  try {
    // Exact query from WorkOrderList.tsx
    let query = supabase
      .from('work_orders')
      .select(`
        id,
        work_order_number,
        status,
        weekly_statement_id,
        client_id,
        total_amount,
        sent_at,
        approved_at,
        rejected_at,
        created_at
      `)
      .in('client_id', accessibleClientIds);

    // Apply INVOICED filter (line 118-119)
    query = query.eq('status', 'INVOICED');

    // Apply ordering (line 127-128)
    const { data, error } = await query
      .order('sent_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (error) {
      console.error('❌ Query failed:', error.message);
      console.log(`⏱️  Failed after: ${duration}ms`);
      return;
    }

    console.log(`✅ Query succeeded in ${duration}ms`);
    console.log(`📦 Returned ${data?.length || 0} work orders`);

    if (duration > 10000) {
      console.log('🚨 TIMEOUT! Query took longer than 10 seconds');
    } else if (duration > 5000) {
      console.log('⚠️  SLOW! Query took longer than 5 seconds');
    } else if (duration > 2000) {
      console.log('⚡ Acceptable, but could be faster');
    } else {
      console.log('⚡ Fast query!');
    }

    if (data && data.length > 0) {
      console.log('\n📋 Results:');
      console.table(data.map(wo => ({
        number: wo.work_order_number,
        status: wo.status,
        sent_at: wo.sent_at,
        created_at: wo.created_at?.substring(0, 10)
      })));

      // Check if WO-2025-0013 is in results
      const foundWO = data.find(wo => wo.work_order_number === 'WO-2025-0013');
      if (foundWO) {
        console.log('\n✅ WO-2025-0013 IS in query results');
      } else {
        console.log('\n❌ WO-2025-0013 NOT in query results (this should not happen!)');
      }
    }

  } catch (err) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    console.error(`❌ Query error after ${duration}ms:`, err.message);
  }
}

// Run test 3 times to check consistency
async function runTests() {
  for (let i = 1; i <= 3; i++) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`TEST RUN #${i}`);
    console.log('='.repeat(70));
    await testQuery();

    if (i < 3) {
      console.log('\nWaiting 2 seconds before next test...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('Performance test complete\n');
}

runTests().catch(console.error);
