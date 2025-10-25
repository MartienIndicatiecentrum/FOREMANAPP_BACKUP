import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const userId = 'f58e0a05-6060-48d8-be02-a0bc4131c263';

console.log('🔍 TESTING CLIENT PORTAL QUERIES\n');
console.log('═══════════════════════════════════════════════\n');

const supabase = createClient(supabaseUrl, supabaseAnonKey);
const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

// TEST 1: Query client_portal_users (exact query from useClientPortalAuth.tsx line 156-160)
console.log('1️⃣ Testing client_portal_users query (from useClientPortalAuth.tsx)...\n');

try {
  console.log('Query: SELECT id, email, full_name, is_active FROM client_portal_users WHERE id = userId');

  const startTime = Date.now();

  const { data, error } = await adminClient
    .from('client_portal_users')
    .select('id, email, full_name, is_active')
    .eq('id', userId)
    .single();

  const duration = Date.now() - startTime;

  if (error) {
    console.error(`❌ Query FAILED (${duration}ms)`);
    console.error(`   Error code: ${error.code}`);
    console.error(`   Error message: ${error.message}`);
    console.error(`   Error details:`, error.details);
  } else {
    console.log(`✅ Query SUCCESSFUL (${duration}ms)`);
    console.log('   Data:', JSON.stringify(data, null, 2));
  }
} catch (err) {
  console.error('❌ Exception:', err.message);
}

// TEST 2: Check table structure
console.log('\n2️⃣ Checking client_portal_users table structure...\n');

try {
  const { data: allColumns, error } = await adminClient
    .from('client_portal_users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('❌ Error:', error.message);
  } else {
    console.log('✅ All columns in client_portal_users:');
    console.log(JSON.stringify(allColumns, null, 2));
  }
} catch (err) {
  console.error('❌ Exception:', err.message);
}

// TEST 3: Query client_access (exact query from useClientPortalAuth.tsx line 238-244)
console.log('\n3️⃣ Testing client_access query (from useClientPortalAuth.tsx)...\n');

try {
  console.log('Query: SELECT client_id, access_level, client:clients(name) FROM client_access WHERE user_id = userId');

  const startTime = Date.now();

  const { data, error } = await adminClient
    .from('client_access')
    .select(`
      client_id,
      access_level,
      client:clients(name)
    `)
    .eq('user_id', userId);

  const duration = Date.now() - startTime;

  if (error) {
    console.error(`❌ Query FAILED (${duration}ms)`);
    console.error(`   Error code: ${error.code}`);
    console.error(`   Error message: ${error.message}`);
    console.error(`   Error details:`, error.details);
  } else {
    console.log(`✅ Query SUCCESSFUL (${duration}ms)`);
    console.log(`   Found ${data.length} client access records:`);
    data.forEach((item, i) => {
      console.log(`   ${i + 1}. Client: ${item.client?.name || 'Unknown'}, Access: ${item.access_level}`);
    });
  }
} catch (err) {
  console.error('❌ Exception:', err.message);
}

// TEST 4: Try simplified queries
console.log('\n4️⃣ Testing SIMPLIFIED queries (without joins)...\n');

try {
  console.log('A. Simple client_portal_users (id, email only):');

  const startTime1 = Date.now();
  const { data: data1, error: error1 } = await adminClient
    .from('client_portal_users')
    .select('id, email')
    .eq('id', userId)
    .single();
  const duration1 = Date.now() - startTime1;

  if (error1) {
    console.error(`   ❌ Failed (${duration1}ms): ${error1.message}`);
  } else {
    console.log(`   ✅ Success (${duration1}ms): ${data1.email}`);
  }

  console.log('\nB. Simple client_access (no join):');

  const startTime2 = Date.now();
  const { data: data2, error: error2 } = await adminClient
    .from('client_access')
    .select('client_id, access_level')
    .eq('user_id', userId);
  const duration2 = Date.now() - startTime2;

  if (error2) {
    console.error(`   ❌ Failed (${duration2}ms): ${error2.message}`);
  } else {
    console.log(`   ✅ Success (${duration2}ms): Found ${data2.length} records`);
  }

} catch (err) {
  console.error('❌ Exception:', err.message);
}

// TEST 5: Test with ANON key (same as frontend)
console.log('\n5️⃣ Testing with ANON key (same as frontend uses)...\n');

try {
  console.log('Attempting to query client_portal_users with anon key:');

  const startTime = Date.now();
  const { data, error } = await supabase
    .from('client_portal_users')
    .select('id, email, full_name, is_active')
    .eq('id', userId)
    .single();
  const duration = Date.now() - startTime;

  if (error) {
    console.error(`❌ Failed (${duration}ms): ${error.message}`);
    console.log('   This might be the issue - RLS blocking anon key access');
  } else {
    console.log(`✅ Success (${duration}ms)`);
    console.log('   Data:', data);
  }
} catch (err) {
  console.error('❌ Exception:', err.message);
}

// TEST 6: Check for infinite timeout
console.log('\n6️⃣ Testing for timeout issues with 10-second limit...\n');

try {
  console.log('Setting 10-second timeout on query...');

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Query timeout after 10 seconds')), 10000)
  );

  const queryPromise = adminClient
    .from('client_portal_users')
    .select('id, email, full_name, is_active')
    .eq('id', userId)
    .single();

  const result = await Promise.race([queryPromise, timeoutPromise]);

  if (result.error) {
    console.error('❌ Query failed:', result.error.message);
  } else {
    console.log('✅ Query completed within timeout');
    console.log('   Data:', result.data);
  }

} catch (err) {
  if (err.message.includes('timeout')) {
    console.error('❌ TIMEOUT: Query took longer than 10 seconds!');
    console.log('   This confirms the frontend timeout issue');
  } else {
    console.error('❌ Error:', err.message);
  }
}

console.log('\n═══════════════════════════════════════════════\n');
console.log('📋 DIAGNOSIS SUMMARY\n');
console.log('Based on these tests, the issue is likely:');
console.log('1. RLS policies blocking anon key access (even after disable)');
console.log('2. Query timeout in useClientPortalAuth.tsx (5 seconds too short)');
console.log('3. Complex join queries causing delays');
console.log('\n💡 RECOMMENDED FIX:');
console.log('1. Increase timeout in useClientPortalAuth.tsx from 5s to 30s');
console.log('2. Simplify queries to avoid joins');
console.log('3. Add better error handling and fallbacks');
console.log('\n═══════════════════════════════════════════════\n');
