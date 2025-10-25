/**
 * Add complete mock data for all tables
 * Includes: timesheets, timesheet_entries, machine_usage, overtime_hours,
 * weekly_statements, work_orders
 */
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM3raZtqoIvoXld3b3C6p7yWUV1xs3v3C5K2L1Y2E';

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function addCompleteMockData() {
  console.log('🚀 Adding complete mock data to database...\n');

  try {
    // First, get existing data IDs
    console.log('📋 Fetching existing data...\n');

    const { data: clients } = await supabase.from('clients').select('id, name');
    const { data: projects } = await supabase.from('projects').select('id, name, client_id');
    const { data: locations } = await supabase.from('locations').select('id, name, project_id');
    const { data: staff } = await supabase.from('staff').select('id, name');
    const { data: functions } = await supabase.from('functions').select('id, name');
    const { data: machines } = await supabase.from('machines').select('id, name');

    console.log(`   Found: ${clients?.length || 0} clients, ${projects?.length || 0} projects, ${locations?.length || 0} locations`);
    console.log(`   Found: ${staff?.length || 0} staff, ${functions?.length || 0} functions, ${machines?.length || 0} machines\n`);

    if (!projects || projects.length === 0) {
      console.error('❌ No projects found. Please run the basic mock data script first.');
      process.exit(1);
    }

    // Use first foreman from staff
    const foremanId = staff?.[0]?.id;
    const adminUserId = '2e7781f9-64dd-47aa-bace-451e931066f9'; // Admin test user

    // ========================================
    // 1. CREATE TIMESHEETS (Week 41-43 October 2024)
    // ========================================
    console.log('📋 Inserting timesheets...');

    const timesheets = [
      // Week 41 - Different projects and statuses
      {
        id: 'd0000001-0001-0001-0001-000000000001',
        week_number: 41,
        year: 2024,
        date: '2024-10-07', // Monday Week 41
        location_id: locations?.[0]?.id,
        project_id: projects?.[0]?.id,
        foreman_id: foremanId,
        status: 'APPROVED',
        notes: 'Week 41 - Maandag - Normale werkdag',
        submitted_at: '2024-10-07T18:00:00Z',
        approved_at: '2024-10-08T09:00:00Z',
        approved_by: adminUserId
      },
      {
        id: 'd0000002-0002-0002-0002-000000000002',
        week_number: 41,
        year: 2024,
        date: '2024-10-08', // Tuesday Week 41
        location_id: locations?.[0]?.id,
        project_id: projects?.[0]?.id,
        foreman_id: foremanId,
        status: 'APPROVED',
        notes: 'Week 41 - Dinsdag - Met overuren',
        submitted_at: '2024-10-08T18:00:00Z',
        approved_at: '2024-10-09T09:00:00Z',
        approved_by: adminUserId
      },
      {
        id: 'd0000003-0003-0003-0003-000000000003',
        week_number: 41,
        year: 2024,
        date: '2024-10-09', // Wednesday Week 41
        location_id: locations?.[1]?.id,
        project_id: projects?.[1]?.id,
        foreman_id: foremanId,
        status: 'SUBMITTED',
        notes: 'Week 41 - Woensdag - Nieuwe locatie',
        submitted_at: '2024-10-09T18:00:00Z'
      },
      {
        id: 'd0000004-0004-0004-0004-000000000004',
        week_number: 41,
        year: 2024,
        date: '2024-10-10', // Thursday Week 41
        location_id: locations?.[1]?.id,
        project_id: projects?.[1]?.id,
        foreman_id: foremanId,
        status: 'SUBMITTED',
        notes: 'Week 41 - Donderdag',
        submitted_at: '2024-10-10T18:00:00Z'
      },
      {
        id: 'd0000005-0005-0005-0005-000000000005',
        week_number: 41,
        year: 2024,
        date: '2024-10-11', // Friday Week 41
        location_id: locations?.[1]?.id,
        project_id: projects?.[1]?.id,
        foreman_id: foremanId,
        status: 'DRAFT',
        notes: 'Week 41 - Vrijdag - Nog niet ingediend'
      },

      // Week 42 - More variety
      {
        id: 'd0000006-0006-0006-0006-000000000006',
        week_number: 42,
        year: 2024,
        date: '2024-10-14', // Monday Week 42
        location_id: locations?.[2]?.id,
        project_id: projects?.[2]?.id,
        foreman_id: foremanId,
        status: 'APPROVED',
        notes: 'Week 42 - Maandag - Schiphol project',
        submitted_at: '2024-10-14T18:00:00Z',
        approved_at: '2024-10-15T09:00:00Z',
        approved_by: adminUserId
      },
      {
        id: 'd0000007-0007-0007-0007-000000000007',
        week_number: 42,
        year: 2024,
        date: '2024-10-15', // Tuesday Week 42
        location_id: locations?.[2]?.id,
        project_id: projects?.[2]?.id,
        foreman_id: foremanId,
        status: 'APPROVED',
        notes: 'Week 42 - Dinsdag',
        submitted_at: '2024-10-15T18:00:00Z',
        approved_at: '2024-10-16T09:00:00Z',
        approved_by: adminUserId
      }
    ];

    const { error: timesheetsError } = await supabase
      .from('timesheets')
      .upsert(timesheets, { onConflict: 'id' });

    if (timesheetsError) {
      console.error('   ❌ Error:', timesheetsError.message);
    } else {
      console.log(`   ✅ ${timesheets.length} timesheets inserted\n`);
    }

    // ========================================
    // 2. CREATE TIMESHEET ENTRIES
    // ========================================
    console.log('📋 Inserting timesheet entries...');

    const timesheetEntries = [
      // Timesheet 1 - Monday Week 41
      {
        id: 'e0000001-0001-0001-0001-000000000001',
        timesheet_id: timesheets[0].id,
        staff_id: staff?.[0]?.id,
        function_id: functions?.[0]?.id, // Timmerman
        regular_hours: 8.0,
        overtime_hours: 0,
        notes: 'Kozijnen geplaatst'
      },
      {
        id: 'e0000002-0002-0002-0002-000000000002',
        timesheet_id: timesheets[0].id,
        staff_id: staff?.[1]?.id,
        function_id: functions?.[1]?.id, // Metselaar
        regular_hours: 8.0,
        overtime_hours: 0,
        notes: 'Muren gemetseld'
      },
      {
        id: 'e0000003-0003-0003-0003-000000000003',
        timesheet_id: timesheets[0].id,
        staff_id: staff?.[2]?.id,
        function_id: functions?.[2]?.id, // Loodgieter
        regular_hours: 7.5,
        overtime_hours: 0,
        notes: 'Leidingen gelegd'
      },

      // Timesheet 2 - Tuesday Week 41 (with overtime)
      {
        id: 'e0000004-0004-0004-0004-000000000004',
        timesheet_id: timesheets[1].id,
        staff_id: staff?.[0]?.id,
        function_id: functions?.[0]?.id,
        regular_hours: 8.0,
        overtime_hours: 2.0,
        notes: 'Overuren voor deadline'
      },
      {
        id: 'e0000005-0005-0005-0005-000000000005',
        timesheet_id: timesheets[1].id,
        staff_id: staff?.[1]?.id,
        function_id: functions?.[1]?.id,
        regular_hours: 8.0,
        overtime_hours: 2.0,
        notes: 'Overuren voor deadline'
      },
      {
        id: 'e0000006-0006-0006-0006-000000000006',
        timesheet_id: timesheets[1].id,
        staff_id: staff?.[3]?.id, // Elektricien
        function_id: functions?.[3]?.id,
        regular_hours: 8.0,
        overtime_hours: 1.5,
        notes: 'Bedrading afgemaakt'
      },

      // Timesheet 3 - Wednesday Week 41
      {
        id: 'e0000007-0007-0007-0007-000000000007',
        timesheet_id: timesheets[2].id,
        staff_id: staff?.[4]?.id, // Schilder
        function_id: functions?.[4]?.id,
        regular_hours: 8.0,
        overtime_hours: 0,
        notes: 'Eerste laag aangebracht'
      },
      {
        id: 'e0000008-0008-0008-0008-000000000008',
        timesheet_id: timesheets[2].id,
        staff_id: staff?.[5]?.id, // Tegelzetter
        function_id: functions?.[5]?.id,
        regular_hours: 7.0,
        overtime_hours: 0,
        notes: 'Badkamer betegeld'
      },

      // Week 42 entries
      {
        id: 'e0000009-0009-0009-0009-000000000009',
        timesheet_id: timesheets[5].id,
        staff_id: staff?.[0]?.id,
        function_id: functions?.[0]?.id,
        regular_hours: 8.0,
        overtime_hours: 0,
        notes: 'Schiphol werkzaamheden'
      },
      {
        id: 'e0000010-0010-0010-0010-000000000010',
        timesheet_id: timesheets[5].id,
        staff_id: staff?.[6]?.id, // ZZP'er
        function_id: functions?.[6]?.id,
        regular_hours: 8.0,
        overtime_hours: 0,
        notes: 'Klusswerk'
      }
    ];

    const { error: entriesError } = await supabase
      .from('timesheet_entries')
      .upsert(timesheetEntries, { onConflict: 'id' });

    if (entriesError) {
      console.error('   ❌ Error:', entriesError.message);
    } else {
      console.log(`   ✅ ${timesheetEntries.length} timesheet entries inserted\n`);
    }

    // ========================================
    // 3. CREATE MACHINE USAGE
    // ========================================
    console.log('📋 Inserting machine usage...');

    const machineUsage = [
      {
        id: 'f0000001-0001-0001-0001-000000000001',
        timesheet_id: timesheets[0].id,
        timesheet_entry_id: timesheetEntries[0].id,
        machine_id: machines?.[0]?.id, // Torenkraan
        quantity: 1,
        notes: 'Materiaal gehesen'
      },
      {
        id: 'f0000002-0002-0002-0002-000000000002',
        timesheet_id: timesheets[1].id,
        timesheet_entry_id: timesheetEntries[3].id,
        machine_id: machines?.[1]?.id, // Mobiele kraan
        quantity: 1,
        notes: 'Zware lasten verplaatst'
      },
      {
        id: 'f0000003-0003-0003-0003-000000000003',
        timesheet_id: timesheets[2].id,
        timesheet_entry_id: timesheetEntries[6].id,
        machine_id: machines?.[2]?.id, // Hoogwerker
        quantity: 1,
        notes: 'Werk op hoogte'
      },
      {
        id: 'f0000004-0004-0004-0004-000000000004',
        timesheet_id: timesheets[5].id,
        timesheet_entry_id: timesheetEntries[8].id,
        machine_id: machines?.[3]?.id, // Minigraver
        quantity: 1,
        notes: 'Grondwerk'
      }
    ];

    const { error: machineError } = await supabase
      .from('machine_usage')
      .upsert(machineUsage, { onConflict: 'id' });

    if (machineError) {
      console.error('   ❌ Error:', machineError.message);
    } else {
      console.log(`   ✅ ${machineUsage.length} machine usage records inserted\n`);
    }

    // ========================================
    // 4. CREATE OVERTIME HOURS
    // ========================================
    console.log('📋 Inserting overtime hours...');

    const overtimeHours = [
      {
        id: 'a7000001-0001-0001-0001-000000000001',
        timesheet_entry_id: timesheetEntries[3].id, // Tuesday entry with overtime
        day_of_week: 'TUESDAY',
        hours: 2.0,
        percentage: 150 // 150% tarief
      },
      {
        id: 'a7000002-0002-0002-0002-000000000002',
        timesheet_entry_id: timesheetEntries[4].id,
        day_of_week: 'TUESDAY',
        hours: 2.0,
        percentage: 150
      },
      {
        id: 'a7000003-0003-0003-0003-000000000003',
        timesheet_entry_id: timesheetEntries[5].id,
        day_of_week: 'TUESDAY',
        hours: 1.5,
        percentage: 150
      }
    ];

    const { error: overtimeError } = await supabase
      .from('overtime_hours')
      .upsert(overtimeHours, { onConflict: 'id' });

    if (overtimeError) {
      console.error('   ❌ Error:', overtimeError.message);
    } else {
      console.log(`   ✅ ${overtimeHours.length} overtime hours records inserted\n`);
    }

    // ========================================
    // 5. CREATE WEEKLY STATEMENTS
    // ========================================
    console.log('📋 Inserting weekly statements...');

    const weeklyStatements = [
      {
        id: 'a8000001-0001-0001-0001-000000000001',
        week_number: 41,
        year: 2024,
        project_id: projects?.[0]?.id,
        location_id: locations?.[0]?.id,
        total_hours: 47.5, // 3 workers * ~8 hours for 2 days
        total_cost: 4750.00,
        status: 'APPROVED',
        notes: 'Week 41 - Project Amsterdam Centrum'
      },
      {
        id: 'a8000002-0002-0002-0002-000000000002',
        week_number: 42,
        year: 2024,
        project_id: projects?.[2]?.id,
        location_id: locations?.[2]?.id,
        total_hours: 32.0,
        total_cost: 3200.00,
        status: 'APPROVED',
        notes: 'Week 42 - Schiphol Terminal'
      },
      {
        id: 'a8000003-0003-0003-0003-000000000003',
        week_number: 43,
        year: 2024,
        project_id: projects?.[1]?.id,
        location_id: locations?.[1]?.id,
        total_hours: 40.0,
        total_cost: 4000.00,
        status: 'DRAFT',
        notes: 'Week 43 - Nog niet afgerond'
      }
    ];

    const { error: statementsError } = await supabase
      .from('weekly_statements')
      .upsert(weeklyStatements, { onConflict: 'id' });

    if (statementsError) {
      console.error('   ❌ Error:', statementsError.message);
    } else {
      console.log(`   ✅ ${weeklyStatements.length} weekly statements inserted\n`);
    }

    // ========================================
    // 6. CREATE WORK ORDERS
    // ========================================
    console.log('📋 Inserting work orders...');

    const workOrders = [
      {
        id: 'a9000001-0001-0001-0001-000000000001',
        work_order_number: 'WO-2024-001',
        client_id: clients?.[0]?.id,
        project_id: projects?.[0]?.id,
        weekly_statement_id: weeklyStatements[0].id,
        status: 'APPROVED',
        total_amount: 4750.00,
        description: 'Werkbon Week 41 - Amsterdam Centrum renovatie',
        sent_at: '2024-10-12T10:00:00Z',
        approved_at: '2024-10-13T14:00:00Z'
      },
      {
        id: 'a9000002-0002-0002-0002-000000000002',
        work_order_number: 'WO-2024-002',
        client_id: clients?.[2]?.id,
        project_id: projects?.[2]?.id,
        weekly_statement_id: weeklyStatements[1].id,
        status: 'SENT',
        total_amount: 3200.00,
        description: 'Werkbon Week 42 - Schiphol Terminal aanpassingen',
        sent_at: '2024-10-18T10:00:00Z'
      },
      {
        id: 'a9000003-0003-0003-0003-000000000003',
        work_order_number: 'WO-2024-003',
        client_id: clients?.[1]?.id,
        project_id: projects?.[1]?.id,
        weekly_statement_id: weeklyStatements[2].id,
        status: 'DRAFT',
        total_amount: 4000.00,
        description: 'Werkbon Week 43 - BAM Utiliteitsbouw'
      }
    ];

    const { error: workOrdersError } = await supabase
      .from('work_orders')
      .upsert(workOrders, { onConflict: 'id' });

    if (workOrdersError) {
      console.error('   ❌ Error:', workOrdersError.message);
    } else {
      console.log(`   ✅ ${workOrders.length} work orders inserted\n`);
    }

    // ========================================
    // 7. VERIFICATION
    // ========================================
    console.log('🔍 Verifying inserted data...\n');

    const verifications = [
      { table: 'timesheets', count: timesheets.length },
      { table: 'timesheet_entries', count: timesheetEntries.length },
      { table: 'machine_usage', count: machineUsage.length },
      { table: 'overtime_hours', count: overtimeHours.length },
      { table: 'weekly_statements', count: weeklyStatements.length },
      { table: 'work_orders', count: workOrders.length }
    ];

    for (const { table, count } of verifications) {
      const { count: actualCount, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`   ❌ ${table}: Error - ${error.message}`);
      } else {
        console.log(`   ✅ ${table}: ${actualCount} records (expected ${count})`);
      }
    }

    console.log('\n✅ Complete mock data insertion finished!\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

addCompleteMockData();
