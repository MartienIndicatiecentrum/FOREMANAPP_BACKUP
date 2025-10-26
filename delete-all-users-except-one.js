import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const KEEP_EMAIL = 'martienstrik@hotmail.com';

async function deleteAllUsersExceptOne() {
  console.log('🗑️  Starting complete user deletion process...\n');
  console.log('⚠️  This will delete ALL data for users except: ' + KEEP_EMAIL + '\n');

  try {
    // Step 1: Get all auth users
    console.log('📋 Step 1: Fetching all users...');
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error('❌ Error fetching users:', authError.message);
      return;
    }

    // Filter users to delete
    const userToKeep = authData.users.find(u => u.email === KEEP_EMAIL);
    const usersToDelete = authData.users.filter(u => u.email !== KEEP_EMAIL);

    if (!userToKeep) {
      console.error('❌ ERROR: Could not find user to keep: ' + KEEP_EMAIL);
      return;
    }

    const userIdsToDelete = usersToDelete.map(u => u.id);

    console.log(`   ✅ Found ${usersToDelete.length} users to delete`);
    console.log(`   ✅ Keeping: ${userToKeep.email} (${userToKeep.id})\n`);

    // Step 2: Delete timesheet_entries (references timesheets)
    console.log('📋 Step 2: Deleting timesheet_entries...');
    const { error: entriesError } = await supabase
      .from('timesheet_entries')
      .delete()
      .in('timesheet_id',
        supabase.from('timesheets').select('id').in('user_id', userIdsToDelete)
      );

    if (entriesError) {
      console.log(`   ⚠️  Warning: ${entriesError.message}`);
    } else {
      console.log('   ✅ Deleted timesheet_entries');
    }

    // Step 3: Delete overtime_hours (references timesheets)
    console.log('📋 Step 3: Deleting overtime_hours...');
    const { error: overtimeError } = await supabase
      .from('overtime_hours')
      .delete()
      .in('timesheet_id',
        supabase.from('timesheets').select('id').in('user_id', userIdsToDelete)
      );

    if (overtimeError) {
      console.log(`   ⚠️  Warning: ${overtimeError.message}`);
    } else {
      console.log('   ✅ Deleted overtime_hours');
    }

    // Step 4: Delete machine_usage (references timesheets)
    console.log('📋 Step 4: Deleting machine_usage...');
    const { error: machineError } = await supabase
      .from('machine_usage')
      .delete()
      .in('timesheet_id',
        supabase.from('timesheets').select('id').in('user_id', userIdsToDelete)
      );

    if (machineError) {
      console.log(`   ⚠️  Warning: ${machineError.message}`);
    } else {
      console.log('   ✅ Deleted machine_usage');
    }

    // Step 5: Delete timesheets
    console.log('📋 Step 5: Deleting timesheets...');
    const { error: timesheetsError } = await supabase
      .from('timesheets')
      .delete()
      .in('user_id', userIdsToDelete);

    if (timesheetsError) {
      console.log(`   ⚠️  Warning: ${timesheetsError.message}`);
    } else {
      console.log('   ✅ Deleted timesheets');
    }

    // Step 6: Delete work_orders (where user is foreman)
    console.log('📋 Step 6: Deleting work_orders...');
    const { error: workOrdersError } = await supabase
      .from('work_orders')
      .delete()
      .in('foreman_id', userIdsToDelete);

    if (workOrdersError) {
      console.log(`   ⚠️  Warning: ${workOrdersError.message}`);
    } else {
      console.log('   ✅ Deleted work_orders');
    }

    // Step 7: Delete weekly_statements (where user is foreman)
    console.log('📋 Step 7: Deleting weekly_statements...');
    const { error: statementsError } = await supabase
      .from('weekly_statements')
      .delete()
      .in('foreman_id', userIdsToDelete);

    if (statementsError) {
      console.log(`   ⚠️  Warning: ${statementsError.message}`);
    } else {
      console.log('   ✅ Deleted weekly_statements');
    }

    // Step 8: Delete user_roles
    console.log('📋 Step 8: Deleting user_roles...');
    const { error: rolesError } = await supabase
      .from('user_roles')
      .delete()
      .in('user_id', userIdsToDelete);

    if (rolesError) {
      console.log(`   ⚠️  Warning: ${rolesError.message}`);
    } else {
      console.log('   ✅ Deleted user_roles');
    }

    // Step 9: Delete client_access
    console.log('📋 Step 9: Deleting client_access...');
    const { error: accessError } = await supabase
      .from('client_access')
      .delete()
      .in('user_id', userIdsToDelete);

    if (accessError) {
      console.log(`   ⚠️  Warning: ${accessError.message}`);
    } else {
      console.log('   ✅ Deleted client_access');
    }

    // Step 10: Delete profiles
    console.log('📋 Step 10: Deleting profiles...');
    const { error: profilesError } = await supabase
      .from('profiles')
      .delete()
      .in('id', userIdsToDelete);

    if (profilesError) {
      console.log(`   ⚠️  Warning: ${profilesError.message}`);
    } else {
      console.log('   ✅ Deleted profiles');
    }

    // Step 11: Delete auth users (FINAL STEP)
    console.log('📋 Step 11: Deleting auth users...');
    let deletedCount = 0;
    let errorCount = 0;

    for (const user of usersToDelete) {
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      if (error) {
        console.log(`   ❌ Failed to delete: ${user.email} - ${error.message}`);
        errorCount++;
      } else {
        console.log(`   ✅ Deleted: ${user.email}`);
        deletedCount++;
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('🎉 DELETION COMPLETE!\n');
    console.log('📊 SUMMARY:');
    console.log(`   ✅ Successfully deleted: ${deletedCount} users`);
    console.log(`   ❌ Failed deletions: ${errorCount} users`);
    console.log(`   💾 Kept user: ${userToKeep.email}`);
    console.log('\n' + '='.repeat(80));
    console.log('\n⚠️  Backup location: supabase/backups/full_backup_2025-10-26_12-39-55\n');

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
  }
}

deleteAllUsersExceptOne();
