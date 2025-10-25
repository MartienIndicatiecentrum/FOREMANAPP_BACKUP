import { createClient } from '@supabase/supabase-js';

// Use ANON key exactly like the frontend does
const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo';

const supabase = createClient(supabaseUrl, anonKey);

console.log('🔍 FRONTEND QUERY DIAGNOSTICS');
console.log('Testing with ANON key (same as frontend)');
console.log('URL:', supabaseUrl);
console.log();

// Test 1: Unauthenticated query
console.log('=== TEST 1: Unauthenticated Query ===');
console.log('Attempting to fetch locations without authentication...');

const startTime1 = Date.now();
const { data: locUnauth, error: locUnauthError } = await supabase
  .from('locations')
  .select('id, name');
const duration1 = Date.now() - startTime1;

console.log('Duration:', duration1, 'ms');
console.log('Result:', locUnauth?.length || 0, 'records');
if (locUnauthError) {
  console.log('❌ Error:', locUnauthError.message);
  console.log('Error details:', locUnauthError);
} else {
  console.log('✅ Success');
}
console.log();

// Test 2: Authenticate and try again
console.log('=== TEST 2: Authenticated Query ===');
console.log('Signing in as admin@voormanapp.demo...');

const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
  email: 'admin@voormanapp.demo',
  password: 'Demo123456'
});

if (authError) {
  console.log('❌ Authentication failed:', authError.message);
  process.exit(1);
}

console.log('✅ Authenticated as:', authData.user.email);
console.log('User ID:', authData.user.id);
console.log();

// Test 3: Authenticated locations query
console.log('=== TEST 3: Locations with Auth ===');
const startTime3 = Date.now();
const { data: locations, error: locError } = await supabase
  .from('locations')
  .select('id, name, project_id, projects(name, client_id, clients(name))');
const duration3 = Date.now() - startTime3;

console.log('Duration:', duration3, 'ms');
console.log('Result:', locations?.length || 0, 'records');
if (locError) {
  console.log('❌ Error:', locError.message);
  console.log('Error code:', locError.code);
  console.log('Error details:', JSON.stringify(locError, null, 2));
} else {
  console.log('✅ Success');
  if (locations && locations.length > 0) {
    console.log('Sample:', locations[0].name);
  }
}
console.log();

// Test 4: Staff query
console.log('=== TEST 4: Staff with Auth ===');
const startTime4 = Date.now();
const { data: staff, error: staffError } = await supabase
  .from('staff')
  .select('id, name, email');
const duration4 = Date.now() - startTime4;

console.log('Duration:', duration4, 'ms');
console.log('Result:', staff?.length || 0, 'records');
if (staffError) {
  console.log('❌ Error:', staffError.message);
  console.log('Error details:', JSON.stringify(staffError, null, 2));
} else {
  console.log('✅ Success');
  if (staff && staff.length > 0) {
    console.log('Sample:', staff[0].name);
  }
}
console.log();

// Test 5: Functions query
console.log('=== TEST 5: Functions with Auth ===');
const startTime5 = Date.now();
const { data: functions, error: funcError } = await supabase
  .from('functions')
  .select('id, code, name');
const duration5 = Date.now() - startTime5;

console.log('Duration:', duration5, 'ms');
console.log('Result:', functions?.length || 0, 'records');
if (funcError) {
  console.log('❌ Error:', funcError.message);
} else {
  console.log('✅ Success');
  if (functions && functions.length > 0) {
    console.log('Sample:', functions[0].code);
  }
}
console.log();

// Test 6: Machines query
console.log('=== TEST 6: Machines with Auth ===');
const startTime6 = Date.now();
const { data: machines, error: machError } = await supabase
  .from('machines')
  .select('id, name, unit');
const duration6 = Date.now() - startTime6;

console.log('Duration:', duration6, 'ms');
console.log('Result:', machines?.length || 0, 'records');
if (machError) {
  console.log('❌ Error:', machError.message);
} else {
  console.log('✅ Success');
  if (machines && machines.length > 0) {
    console.log('Sample:', machines[0].name);
  }
}
console.log();

// Summary
console.log('=== SUMMARY ===');
console.log('Unauthenticated locations:', locUnauth?.length || 0, '(', duration1, 'ms )');
console.log('Authenticated locations:', locations?.length || 0, '(', duration3, 'ms )');
console.log('Staff:', staff?.length || 0, '(', duration4, 'ms )');
console.log('Functions:', functions?.length || 0, '(', duration5, 'ms )');
console.log('Machines:', machines?.length || 0, '(', duration6, 'ms )');
console.log();

if (locError || staffError || funcError || machError) {
  console.log('⚠️  ERRORS DETECTED');
  console.log('The frontend is likely experiencing the same errors.');
  console.log('Check RLS policies or authentication issues.');
} else if (duration3 > 3000 || duration4 > 3000) {
  console.log('⚠️  SLOW QUERIES DETECTED');
  console.log('Queries are taking >3 seconds. This causes the "Loading..." issue.');
  console.log('Possible causes: Database performance, complex joins, missing indexes.');
} else {
  console.log('✅ ALL QUERIES SUCCESSFUL');
  console.log('The issue might be frontend-specific (React state, caching, etc.)');
}

await supabase.auth.signOut();
