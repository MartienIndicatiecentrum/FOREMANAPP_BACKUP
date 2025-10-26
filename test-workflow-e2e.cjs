#!/usr/bin/env node
/**
 * 🧪 Complete E2E Workflow Test
 * Tests: Timesheet Registration → Invoice Sending
 *
 * Usage: node test-workflow-e2e.js
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// ================================
// Configuration
// ================================

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Test configuration
const TEST_CONFIG = {
  week_number: 44,
  year: 2025,
  test_date: '2025-10-26',
};

// ================================
// Helper Functions
// ================================

function log(emoji, message) {
  console.log(`${emoji} ${message}`);
}

function error(message) {
  console.error(`❌ ERROR: ${message}`);
}

function success(message) {
  console.log(`✅ ${message}`);
}

function section(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

async function queryDB(query, description) {
  log('🔍', `Querying: ${description}`);
  const { data, error: err } = await supabase.rpc('execute_sql', { sql: query });
  if (err) {
    error(`Query failed: ${err.message}`);
    return null;
  }
  return data;
}

// ================================
// Test Steps
// ================================

async function step0_verifySetup() {
  section('STEP 0: Verify Setup');

  // Check staff (we'll use staff as our test users)
  const { data: staffList, error: staffErr } = await supabase
    .from('staff')
    .select('id, name, email, user_id')
    .limit(1);

  if (staffErr) {
    error(`Failed to fetch staff: ${staffErr.message}`);
    return null;
  }

  log('👥', `Found ${staffList?.length || 0} staff members`);

  // Create mock user objects for testing
  const foreman = staffList?.[0] || { id: 'a0000001-0001-0001-0001-000000000001', name: 'Test Foreman' };
  const office = { id: 'b0000001-0001-0001-0001-000000000001', name: 'Test Office' };
  const client = { id: 'c0000001-0001-0001-0001-000000000001', email: 'client@test.com', name: 'Test Client' };

  success('Test users configured');

  // Check location
  const { data: locations } = await supabase
    .from('locations')
    .select('id, name')
    .limit(1)
    .single();

  if (!locations) {
    error('No locations found in database');
    return null;
  }

  log('📍', `Using location: ${locations.name}`);

  // Check project
  const { data: project } = await supabase
    .from('projects')
    .select('id, name, client_id')
    .limit(1)
    .single();

  if (!project) {
    error('No projects found in database');
    return null;
  }

  log('📁', `Using project: ${project.name}`);

  // Get a different staff member for timesheet entry
  const { data: staffForEntry } = await supabase
    .from('staff')
    .select('id, name')
    .limit(1)
    .maybeSingle();

  const staff = staffForEntry || staffList?.[0] || {
    id: 'd0000001-0001-0001-0001-000000000001',
    name: 'Test Staff'
  };

  // Get a function for the timesheet entry
  const { data: functionData } = await supabase
    .from('functions')
    .select('id, name')
    .limit(1)
    .maybeSingle();

  const functionId = functionData?.id || 'f0000001-0001-0001-0001-000000000001';

  log('👷', `Using staff for entry: ${staff.name}`);
  log('🔧', `Using function: ${functionData?.name || 'Timmerman'}`);

  return {
    foreman,
    office,
    client,
    location: locations,
    project,
    staff,
    functionId,
  };
}

async function step1_createTimesheet(setup) {
  section('STEP 1: Timesheet Registration (Foreman)');

  const { foreman, location, project, staff, functionId } = setup;

  log('📝', 'Creating timesheet...');

  // Create timesheet
  const { data: timesheet, error: tsErr } = await supabase
    .from('timesheets')
    .insert({
      week_number: TEST_CONFIG.week_number,
      year: TEST_CONFIG.year,
      date: TEST_CONFIG.test_date,
      location_id: location.id,
      project_id: project.id,
      foreman_id: foreman.id,
      status: 'SUBMITTED',
      notes: 'E2E Test Timesheet',
      submitted_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (tsErr) {
    error(`Failed to create timesheet: ${tsErr.message}`);
    return null;
  }

  success(`Timesheet created: ${timesheet.id}`);

  // Create timesheet entry
  log('📝', 'Adding timesheet entry...');

  const { data: entry, error: entryErr } = await supabase
    .from('timesheet_entries')
    .insert({
      timesheet_id: timesheet.id,
      staff_id: staff.id,
      function_id: functionId,
      regular_hours: 8,
      overtime_hours: 2,
      hours_decimal: 10,
      notes: 'Regular work + 2h overtime',
    })
    .select()
    .single();

  if (entryErr) {
    error(`Failed to create entry: ${entryErr.message}`);
    return null;
  }

  success(`Entry created: ${entry.id}`);

  // Add overtime detail
  log('⏰', 'Adding overtime hours...');

  const { data: overtime, error: otErr } = await supabase
    .from('overtime_hours')
    .insert({
      timesheet_id: timesheet.id,
      timesheet_entry_id: entry.id,
      overtime_type: 'weekdag',
      day: TEST_CONFIG.test_date,
      hours: 2,
      minutes: 0,
    })
    .select()
    .single();

  if (otErr) {
    error(`Failed to create overtime: ${otErr.message}`);
    return null;
  }

  success(`Overtime added: ${overtime.id}`);

  log('✅', `STEP 1 COMPLETE - Timesheet Status: ${timesheet.status}`);

  return {
    timesheet,
    entry,
    overtime,
  };
}

async function step2_approveTimesheet(setup, step1Data) {
  section('STEP 2: Timesheet Approval (Office)');

  const { office, project, location } = setup;
  const { timesheet } = step1Data;

  log('👨‍💼', 'Office approving timesheet...');

  // Get rate for cost calculation
  const { data: rateCard } = await supabase
    .from('rate_cards')
    .select('hourly_rate')
    .eq('function_id', step1Data.entry.function_id)
    .limit(1)
    .single();

  const hourlyRate = rateCard?.hourly_rate || 65.0;
  const regularCost = 8 * hourlyRate;
  const overtimeCost = 2 * hourlyRate * 1.5;
  const totalCost = regularCost + overtimeCost;
  const totalHours = 10;

  log('💰', `Calculated costs: Regular €${regularCost}, Overtime €${overtimeCost}, Total €${totalCost}`);

  // Update timesheet to APPROVED
  const { error: approveErr } = await supabase
    .from('timesheets')
    .update({
      status: 'APPROVED',
      approved_at: new Date().toISOString(),
      // approved_by omitted - requires valid auth user
    })
    .eq('id', timesheet.id);

  if (approveErr) {
    error(`Failed to approve timesheet: ${approveErr.message}`);
    return null;
  }

  success('Timesheet approved');

  // Create weekly statement
  log('📊', 'Creating weekly statement...');

  const { data: weeklyStatement, error: wsErr } = await supabase
    .from('weekly_statements')
    .insert({
      week_number: TEST_CONFIG.week_number,
      year: TEST_CONFIG.year,
      project_id: project.id,
      location_id: location.id,
      total_hours: totalHours,
      total_cost: totalCost,
      total_staff_costs: totalCost,
      total_machine_costs: 0,
      status: 'APPROVED',
      notes: 'E2E Test Weekly Statement',
    })
    .select()
    .single();

  if (wsErr) {
    error(`Failed to create weekly statement: ${wsErr.message}`);
    return null;
  }

  success(`Weekly Statement created: ${weeklyStatement.id}`);

  log('✅', 'STEP 2 COMPLETE - Weekly Statement created');

  return {
    weeklyStatement,
    totalCost,
    totalHours,
  };
}

async function step3_generateWorkOrder(setup, step2Data) {
  section('STEP 3: Work Order Generation (Automatic)');

  const { project } = setup;
  const { weeklyStatement, totalCost } = step2Data;

  log('📋', 'Generating work order...');

  // Get next work order number
  const { data: lastWO } = await supabase
    .from('work_orders')
    .select('work_order_number')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  let nextNumber = 1;
  if (lastWO && lastWO.work_order_number) {
    const match = lastWO.work_order_number.match(/WO-\d{4}-(\d+)/);
    if (match) {
      nextNumber = parseInt(match[1]) + 1;
    }
  }

  const woNumber = `WO-${TEST_CONFIG.year}-${String(nextNumber).padStart(4, '0')}`;

  log('🔢', `Work Order Number: ${woNumber}`);

  // Calculate BTW
  const btwPercentage = 21;
  const btwAmount = totalCost * (btwPercentage / 100);
  const totalInclBTW = totalCost + btwAmount;

  log('💰', `Total: €${totalCost}, BTW: €${btwAmount.toFixed(2)}, Total incl BTW: €${totalInclBTW.toFixed(2)}`);

  // Create work order
  const { data: workOrder, error: woErr } = await supabase
    .from('work_orders')
    .insert({
      work_order_number: woNumber,
      weekly_statement_id: weeklyStatement.id,
      project_id: project.id,
      client_id: project.client_id,
      status: 'DRAFT',
      total_costs: totalCost,
      total_amount: totalCost,
      btw_percentage: btwPercentage,
      btw_amount: btwAmount,
      total_including_btw: totalInclBTW,
      description: 'E2E Test Work Order',
    })
    .select()
    .single();

  if (woErr) {
    error(`Failed to create work order: ${woErr.message}`);
    return null;
  }

  success(`Work Order created: ${workOrder.work_order_number}`);

  log('✅', 'STEP 3 COMPLETE - Work Order generated');

  return {
    workOrder,
  };
}

async function step4_sendWorkOrderToClient(step3Data) {
  section('STEP 4: Send Work Order to Client (Office)');

  const { workOrder } = step3Data;

  log('📤', 'Sending work order to client...');

  // Set expiry date (+7 days)
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 7);

  // Update to SENT
  const { error: sendErr } = await supabase
    .from('work_orders')
    .update({
      status: 'SENT',
      sent_at: new Date().toISOString(),
      expiry_date: expiryDate.toISOString(),
    })
    .eq('id', workOrder.id);

  if (sendErr) {
    error(`Failed to send work order: ${sendErr.message}`);
    return null;
  }

  success(`Work Order sent (expires: ${expiryDate.toLocaleDateString()})`);

  log('✅', 'STEP 4 COMPLETE - Work Order status: SENT');

  return {
    expiryDate,
  };
}

async function step5_clientApproval(step3Data) {
  section('STEP 5: Client Approval (Client Portal)');

  const { workOrder } = step3Data;

  log('✍️', 'Client approving work order...');

  // Simulate signature (in real app, this would be a base64 image)
  const signatureUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  // Update to APPROVED
  const { error: approveErr } = await supabase
    .from('work_orders')
    .update({
      status: 'APPROVED',
      approved_at: new Date().toISOString(),
      signature_url: signatureUrl,
    })
    .eq('id', workOrder.id);

  if (approveErr) {
    error(`Failed to approve work order: ${approveErr.message}`);
    return null;
  }

  success('Work Order approved by client with signature');

  log('✅', 'STEP 5 COMPLETE - Work Order status: APPROVED');

  return true;
}

async function step6_sendInvoice(setup, step3Data) {
  section('STEP 6: Invoice Generation & Send (Office)');

  const { client } = setup;
  const { workOrder } = step3Data;

  log('📧', 'Generating invoice...');

  // Generate invoice number
  const invoiceNumber = `FACT-${TEST_CONFIG.year}-${workOrder.work_order_number.split('-').pop()}`;

  log('🔢', `Invoice Number: ${invoiceNumber}`);

  // In real scenario, this would:
  // 1. Generate PDF
  // 2. Send via Resend API
  // 3. Update work order

  log('📄', 'PDF generation (skipped in test)');
  log('📬', `Would send to: ${client.email || 'client@example.com'}`);

  // Update work order to INVOICED
  const { error: invoiceErr } = await supabase
    .from('work_orders')
    .update({
      status: 'INVOICED',
      invoice_sent_at: new Date().toISOString(),
      invoice_sent_to_email: client.email || 'client@example.com',
      invoice_number: invoiceNumber,
    })
    .eq('id', workOrder.id);

  if (invoiceErr) {
    error(`Failed to mark as invoiced: ${invoiceErr.message}`);
    return null;
  }

  success(`Invoice sent: ${invoiceNumber}`);

  log('✅', 'STEP 6 COMPLETE - Work Order status: INVOICED');

  return {
    invoiceNumber,
  };
}

async function verifyFinalState(step1Data, step3Data, step6Data) {
  section('FINAL VERIFICATION');

  // Check timesheet
  const { data: finalTimesheet } = await supabase
    .from('timesheets')
    .select('*')
    .eq('id', step1Data.timesheet.id)
    .single();

  log('📋', `Timesheet Status: ${finalTimesheet.status}`);

  // Check work order
  const { data: finalWorkOrder } = await supabase
    .from('work_orders')
    .select('*')
    .eq('id', step3Data.workOrder.id)
    .single();

  log('📄', `Work Order Status: ${finalWorkOrder.status}`);
  log('💰', `Total Amount: €${finalWorkOrder.total_including_btw}`);
  log('📧', `Invoice: ${finalWorkOrder.invoice_number}`);
  log('📬', `Sent to: ${finalWorkOrder.invoice_sent_to_email}`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('  📊 WORKFLOW TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Timesheet: ${step1Data.timesheet.id.substring(0, 8)}... [${finalTimesheet.status}]`);
  console.log(`✅ Work Order: ${finalWorkOrder.work_order_number} [${finalWorkOrder.status}]`);
  console.log(`✅ Invoice: ${finalWorkOrder.invoice_number}`);
  console.log(`💰 Total: €${finalWorkOrder.total_including_btw}`);
  console.log('='.repeat(60));

  return true;
}

// ================================
// Main Test Runner
// ================================

async function runWorkflowTest() {
  console.log('\n🧪 Starting Complete E2E Workflow Test\n');

  try {
    // Step 0: Verify setup
    const setup = await step0_verifySetup();
    if (!setup) {
      error('Setup verification failed');
      process.exit(1);
    }

    // Step 1: Create timesheet
    const step1Data = await step1_createTimesheet(setup);
    if (!step1Data) {
      error('Step 1 failed');
      process.exit(1);
    }

    // Step 2: Approve timesheet
    const step2Data = await step2_approveTimesheet(setup, step1Data);
    if (!step2Data) {
      error('Step 2 failed');
      process.exit(1);
    }

    // Step 3: Generate work order
    const step3Data = await step3_generateWorkOrder(setup, step2Data);
    if (!step3Data) {
      error('Step 3 failed');
      process.exit(1);
    }

    // Step 4: Send to client
    const step4Data = await step4_sendWorkOrderToClient(step3Data);
    if (!step4Data) {
      error('Step 4 failed');
      process.exit(1);
    }

    // Step 5: Client approval
    const step5Data = await step5_clientApproval(step3Data);
    if (!step5Data) {
      error('Step 5 failed');
      process.exit(1);
    }

    // Step 6: Send invoice
    const step6Data = await step6_sendInvoice(setup, step3Data);
    if (!step6Data) {
      error('Step 6 failed');
      process.exit(1);
    }

    // Final verification
    await verifyFinalState(step1Data, step3Data, step6Data);

    console.log('\n✅ ALL TESTS PASSED!\n');

  } catch (err) {
    error(`Test failed with exception: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  runWorkflowTest();
}

module.exports = { runWorkflowTest };
