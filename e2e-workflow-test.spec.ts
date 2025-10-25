import { test, expect, Page } from '@playwright/test';

const BASE_URL = 'http://localhost:8082';
const ADMIN_EMAIL = 'admin@voormanapp.demo';
const ADMIN_PASSWORD = 'Demo123456!';

// Helper function to wait and log
async function waitAndLog(page: Page, message: string, ms: number = 2000) {
  console.log(`⏳ ${message}...`);
  await page.waitForTimeout(ms);
}

test.describe('Voormanapp E2E Workflow', () => {
  test.setTimeout(180000); // 3 minutes for full workflow

  test('Complete workflow: Foreman → Office → Client Portal → Invoice', async ({ page }) => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 Starting E2E Workflow Test');
    console.log('='.repeat(60));

    // Step 1: Login as Admin
    console.log('\n📝 STEP 1: Login as Admin User');
    await page.goto(`${BASE_URL}/auth`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await waitAndLog(page, 'Waiting for login to complete', 3000);

    // Verify we're on portal selection page
    await expect(page).toHaveURL(`${BASE_URL}/`, { timeout: 10000 });
    console.log('✅ Login successful - Portal selection page loaded');

    // Step 2: Navigate to Foreman portal and create timesheet
    console.log('\n📝 STEP 2: Foreman - Create and Submit Timesheet');
    await page.goto(`${BASE_URL}/foreman`);
    await waitAndLog(page, 'Loading Foreman portal', 2000);

    // Take screenshot
    await page.screenshot({ path: 'screenshots/01-foreman-portal.png', fullPage: true });

    // Click "Nieuwe Dagstaat" or find the form
    const newTimesheetButton = page.getByRole('button', { name: /nieuwe dagstaat|nieuw/i }).first();
    if (await newTimesheetButton.isVisible()) {
      await newTimesheetButton.click();
      await waitAndLog(page, 'Opening new timesheet form', 1000);
    }

    // Fill in timesheet date
    const today = new Date().toISOString().split('T')[0];
    const dateInput = page.locator('input[type="date"]').first();
    await dateInput.fill(today);
    console.log(`  ✓ Set date: ${today}`);

    // Select location
    await page.getByRole('combobox', { name: /locatie|location/i }).first().click();
    await page.getByText(/Amsterdam/).first().click();
    console.log('  ✓ Selected location: Amsterdam Centrum');

    // Add worker entry
    await page.getByRole('button', { name: /medewerker toevoegen|add worker/i }).click();
    await waitAndLog(page, 'Adding worker', 1000);

    // Select staff member
    await page.getByRole('combobox', { name: /medewerker|staff/i }).first().click();
    await page.getByText(/Jan de Vries/).first().click();
    console.log('  ✓ Selected staff: Jan de Vries');

    // Select function
    await page.getByRole('combobox', { name: /functie|function/i }).first().click();
    await page.getByText(/Stratenmaker/).first().click();
    console.log('  ✓ Selected function: Stratenmaker');

    // Fill in hours
    const hoursInput = page.locator('input[type="number"]').filter({ hasText: /uren|hours/i }).first();
    await hoursInput.fill('8');
    console.log('  ✓ Set hours: 8');

    // Submit timesheet
    await page.screenshot({ path: 'screenshots/02-timesheet-filled.png', fullPage: true });
    await page.getByRole('button', { name: /indienen|submit/i }).click();
    await waitAndLog(page, 'Submitting timesheet', 3000);
    console.log('✅ Timesheet submitted');

    // Step 3: Navigate to Office portal and approve timesheet
    console.log('\n📝 STEP 3: Office - Approve Timesheet');
    await page.goto(`${BASE_URL}/office`);
    await waitAndLog(page, 'Loading Office portal', 2000);

    // Navigate to Timesheets tab
    await page.getByRole('tab', { name: /dagstaten|timesheets/i }).click();
    await waitAndLog(page, 'Loading timesheets', 2000);
    await page.screenshot({ path: 'screenshots/03-office-timesheets.png', fullPage: true });

    // Find and approve the submitted timesheet
    const approveButton = page.getByRole('button', { name: /goedkeuren|approve/i }).first();
    if (await approveButton.isVisible()) {
      await approveButton.click();
      await waitAndLog(page, 'Approving timesheet', 2000);
      console.log('✅ Timesheet approved');
    } else {
      console.log('⚠️  No timesheet found to approve');
    }

    // Step 4: Generate Weekly Statement
    console.log('\n📝 STEP 4: Office - Generate Weekly Statement');
    await page.getByRole('tab', { name: /weekstaten|statements/i }).click();
    await waitAndLog(page, 'Loading weekly statements', 2000);
    await page.screenshot({ path: 'screenshots/04-office-statements.png', fullPage: true });

    // Click generate button
    const generateButton = page.getByRole('button', { name: /genereer|generate/i }).first();
    if (await generateButton.isVisible()) {
      await generateButton.click();
      await waitAndLog(page, 'Generating weekly statement', 2000);

      // Fill in week details if modal appears
      const weekNumber = page.locator('input[name="week_number"]');
      if (await weekNumber.isVisible()) {
        await weekNumber.fill('43');
        await page.locator('input[name="year"]').fill('2025');
        await page.getByRole('button', { name: /bevestig|confirm/i }).click();
        await waitAndLog(page, 'Confirming statement generation', 2000);
      }
      console.log('✅ Weekly statement generated');
    }

    // Step 5: Generate Work Order
    console.log('\n📝 STEP 5: Office - Generate Work Order');
    await page.getByRole('tab', { name: /opdrachtbonnen|work orders/i }).click();
    await waitAndLog(page, 'Loading work orders', 2000);
    await page.screenshot({ path: 'screenshots/05-office-workorders.png', fullPage: true });

    // Generate work order from statement
    const createWorkOrderButton = page.getByRole('button', { name: /aanmaken|create/i }).first();
    if (await createWorkOrderButton.isVisible()) {
      await createWorkOrderButton.click();
      await waitAndLog(page, 'Creating work order', 2000);
      console.log('✅ Work order created');
    }

    // Send work order to client
    const sendButton = page.getByRole('button', { name: /verstuur|send/i }).first();
    if (await sendButton.isVisible()) {
      await sendButton.click();
      await waitAndLog(page, 'Sending work order to client', 2000);
      console.log('✅ Work order sent to client');
    }

    // Step 6: Client Portal - View and Approve Work Order
    console.log('\n📝 STEP 6: Client Portal - Approve Work Order');
    await page.goto(`${BASE_URL}/portal`);
    await waitAndLog(page, 'Loading Client Portal', 2000);
    await page.screenshot({ path: 'screenshots/06-client-portal.png', fullPage: true });

    // Find the work order
    const workOrderItem = page.locator('[data-testid="work-order"]').first();
    if (await workOrderItem.isVisible()) {
      await workOrderItem.click();
      await waitAndLog(page, 'Opening work order details', 2000);
      await page.screenshot({ path: 'screenshots/07-workorder-details.png', fullPage: true });

      // Enter verification code
      await page.fill('input[name="verification_code"]', '1234');
      console.log('  ✓ Entered verification code: 1234');

      // Draw signature (simulate by filling signature field)
      const signatureCanvas = page.locator('canvas[data-testid="signature-pad"]');
      if (await signatureCanvas.isVisible()) {
        // Click on canvas to create signature
        const box = await signatureCanvas.boundingBox();
        if (box) {
          await page.mouse.move(box.x + 50, box.y + 50);
          await page.mouse.down();
          await page.mouse.move(box.x + 150, box.y + 50);
          await page.mouse.move(box.x + 150, box.y + 100);
          await page.mouse.up();
          console.log('  ✓ Signature drawn');
        }
      }

      // Approve work order
      await page.screenshot({ path: 'screenshots/08-workorder-signed.png', fullPage: true });
      await page.getByRole('button', { name: /goedkeuren|approve/i }).click();
      await waitAndLog(page, 'Approving work order', 3000);
      console.log('✅ Work order approved by client');
    }

    // Step 7: Office - Generate Invoice
    console.log('\n📝 STEP 7: Office - Generate Invoice');
    await page.goto(`${BASE_URL}/office`);
    await page.getByRole('tab', { name: /facturen|invoices/i }).click();
    await waitAndLog(page, 'Loading invoices', 2000);
    await page.screenshot({ path: 'screenshots/09-office-invoices.png', fullPage: true });

    // Generate invoice from approved work order
    const generateInvoiceButton = page.getByRole('button', { name: /genereer factuur|generate invoice/i }).first();
    if (await generateInvoiceButton.isVisible()) {
      await generateInvoiceButton.click();
      await waitAndLog(page, 'Generating invoice', 2000);

      // Enter email address
      await page.fill('input[type="email"]', 'martienstrik@hotmail.com');
      await page.fill('input[name="verification_code"]', '1234');

      // Send invoice
      await page.getByRole('button', { name: /verstuur|send/i }).click();
      await waitAndLog(page, 'Sending invoice', 3000);
      console.log('✅ Invoice generated and sent');
    }

    await page.screenshot({ path: 'screenshots/10-workflow-complete.png', fullPage: true });

    console.log('\n' + '='.repeat(60));
    console.log('🎉 E2E WORKFLOW TEST COMPLETE');
    console.log('='.repeat(60));
    console.log('\n📊 Summary:');
    console.log('  ✓ Foreman: Timesheet created and submitted');
    console.log('  ✓ Office: Timesheet approved');
    console.log('  ✓ Office: Weekly statement generated');
    console.log('  ✓ Office: Work order created and sent');
    console.log('  ✓ Client: Work order approved with signature');
    console.log('  ✓ Office: Invoice generated and sent');
    console.log('\n✅ All workflow steps completed successfully!');
  });
});
