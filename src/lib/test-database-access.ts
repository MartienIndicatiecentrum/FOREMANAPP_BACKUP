/**
 * Database Access Test Utility
 *
 * Tests direct database access to diagnose RLS and connection issues
 */

import { supabase } from '@/integrations/supabase/client';

export async function testDatabaseAccess() {
  console.log('🔍 ====================================');
  console.log('🔍 DATABASE ACCESS DIAGNOSTIC TEST');
  console.log('🔍 ====================================');

  // Test 1: Check if user is authenticated
  console.log('\n📋 Test 1: Authentication Check');
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.error('❌ Auth Error:', authError);
      return { success: false, error: 'Not authenticated', details: authError };
    }

    if (!user) {
      console.error('❌ No user found in session');
      return { success: false, error: 'No user in session' };
    }

    console.log('✅ User authenticated:', {
      id: user.id,
      email: user.email,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('❌ Auth check failed:', error);
    return { success: false, error: 'Auth check exception', details: error };
  }

  // Test 2: Check user role
  console.log('\n📋 Test 2: User Role Check');
  try {
    const { data: roles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id);

    if (roleError) {
      console.error('❌ Role Error:', roleError);
    } else {
      console.log('✅ User roles:', roles);
    }
  } catch (error) {
    console.error('❌ Role check failed:', error);
  }

  // Test 3: Simple SELECT from projects (with timeout)
  console.log('\n📋 Test 3: Projects Table SELECT (with 5s timeout)');
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const selectPromise = supabase
      .from('projects')
      .select('id, name')
      .limit(1)
      .abortSignal(controller.signal);

    const { data: projects, error: selectError } = await selectPromise;

    clearTimeout(timeoutId);

    if (selectError) {
      console.error('❌ SELECT Error:', selectError);
      console.error('Error details:', {
        message: selectError.message,
        code: selectError.code,
        details: selectError.details,
        hint: selectError.hint
      });
      return { success: false, error: 'SELECT failed', details: selectError };
    }

    console.log('✅ SELECT successful:', projects);
    return { success: true, projects };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('❌ SELECT timed out after 5 seconds');
      return { success: false, error: 'SELECT timeout' };
    }
    console.error('❌ SELECT exception:', error);
    return { success: false, error: 'SELECT exception', details: error };
  }
}

/**
 * Quick diagnostic - call from console or component
 */
export async function quickDiagnostic() {
  const result = await testDatabaseAccess();

  console.log('\n🔍 ====================================');
  console.log('🔍 DIAGNOSTIC SUMMARY');
  console.log('🔍 ====================================');

  if (result.success) {
    console.log('✅ Database access is working!');
    console.log('Projects found:', result.projects);
  } else {
    console.log('❌ Database access failed!');
    console.log('Error:', result.error);
    if (result.details) {
      console.log('Details:', result.details);
    }

    console.log('\n💡 Suggested fixes:');
    if (result.error === 'Not authenticated') {
      console.log('1. Log in with a valid account');
      console.log('2. Check if session token is valid');
    } else if (result.error === 'SELECT failed') {
      console.log('1. Check RLS policies on projects table');
      console.log('2. Verify user has correct role');
      console.log('3. Check if table exists: SELECT * FROM public.projects LIMIT 1');
    } else if (result.error === 'SELECT timeout') {
      console.log('1. Database connection issue');
      console.log('2. RLS policy causing infinite loop or lock');
      console.log('3. Network connectivity problems');
    }
  }

  console.log('🔍 ====================================');

  return result;
}
