// Complete E2E Test Script
import { chromium } from 'playwright';

async function runE2ETest() {
  console.log('🚀 Starting Complete E2E Test\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const testResults = {
    passed: 0,
    failed: 0,
    errors: []
  };

  try {
    // Test 1: App Loading
    console.log('📱 Testing App Loading...');
    await page.goto('http://localhost:8080');
    await page.waitForLoadState('networkidle');
    
    const title = await page.title();
    if (title.includes('VoormanApp')) {
      console.log('✅ App loaded successfully');
      testResults.passed++;
    } else {
      console.log('❌ App failed to load');
      testResults.failed++;
      testResults.errors.push('App loading failed');
    }

    // Test 2: Login Page
    console.log('\n🔐 Testing Login Page...');
    const loginForm = await page.locator('form').first();
    if (await loginForm.isVisible()) {
      console.log('✅ Login form visible');
      testResults.passed++;
    } else {
      console.log('❌ Login form not visible');
      testResults.failed++;
      testResults.errors.push('Login form not visible');
    }

    // Test 3: Navigation Tabs
    console.log('\n📋 Testing Navigation Tabs...');
    const tabs = ['Dagstaten', 'Goedkeuren', 'Afrekenstaten', 'Facturatie', 'Personeel', 'Tarieven', 'Instellingen'];
    
    for (const tab of tabs) {
      try {
        const tabElement = await page.locator(`text=${tab}`).first();
        if (await tabElement.isVisible()) {
          console.log(`✅ Tab "${tab}" visible`);
          testResults.passed++;
        } else {
          console.log(`❌ Tab "${tab}" not visible`);
          testResults.failed++;
          testResults.errors.push(`Tab "${tab}" not visible`);
        }
      } catch (error) {
        console.log(`❌ Error testing tab "${tab}":`, error.message);
        testResults.failed++;
        testResults.errors.push(`Tab "${tab}" error: ${error.message}`);
      }
    }

    // Test 4: Timesheet Form
    console.log('\n📝 Testing Timesheet Form...');
    try {
      const dagstatenTab = await page.locator('text=Dagstaten').first();
      await dagstatenTab.click();
      await page.waitForTimeout(1000);
      
      // Check for form elements
      const locationSelect = await page.locator('select').first();
      if (await locationSelect.isVisible()) {
        console.log('✅ Location dropdown visible');
        testResults.passed++;
      } else {
        console.log('❌ Location dropdown not visible');
        testResults.failed++;
        testResults.errors.push('Location dropdown not visible');
      }
    } catch (error) {
      console.log('❌ Error testing timesheet form:', error.message);
      testResults.failed++;
      testResults.errors.push(`Timesheet form error: ${error.message}`);
    }

    // Test 5: Staff Management
    console.log('\n👥 Testing Staff Management...');
    try {
      const personeelTab = await page.locator('text=Personeel').first();
      await personeelTab.click();
      await page.waitForTimeout(1000);
      
      const staffTable = await page.locator('table').first();
      if (await staffTable.isVisible()) {
        console.log('✅ Staff table visible');
        testResults.passed++;
      } else {
        console.log('❌ Staff table not visible');
        testResults.failed++;
        testResults.errors.push('Staff table not visible');
      }
    } catch (error) {
      console.log('❌ Error testing staff management:', error.message);
      testResults.failed++;
      testResults.errors.push(`Staff management error: ${error.message}`);
    }

    // Test 6: Rates Management
    console.log('\n💰 Testing Rates Management...');
    try {
      const tarievenTab = await page.locator('text=Tarieven').first();
      await tarievenTab.click();
      await page.waitForTimeout(1000);
      
      const ratesContent = await page.locator('text=Tarieven').first();
      if (await ratesContent.isVisible()) {
        console.log('✅ Rates page visible');
        testResults.passed++;
      } else {
        console.log('❌ Rates page not visible');
        testResults.failed++;
        testResults.errors.push('Rates page not visible');
      }
    } catch (error) {
      console.log('❌ Error testing rates management:', error.message);
      testResults.failed++;
      testResults.errors.push(`Rates management error: ${error.message}`);
    }

    // Test 7: Settings Page
    console.log('\n⚙️ Testing Settings Page...');
    try {
      const instellingenTab = await page.locator('text=Instellingen').first();
      await instellingenTab.click();
      await page.waitForTimeout(1000);
      
      const settingsContent = await page.locator('text=Instellingen').first();
      if (await settingsContent.isVisible()) {
        console.log('✅ Settings page visible');
        testResults.passed++;
      } else {
        console.log('❌ Settings page not visible');
        testResults.failed++;
        testResults.errors.push('Settings page not visible');
      }
    } catch (error) {
      console.log('❌ Error testing settings page:', error.message);
      testResults.failed++;
      testResults.errors.push(`Settings page error: ${error.message}`);
    }

    // Test 8: Check Console Errors
    console.log('\n🔍 Checking Console Errors...');
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.waitForTimeout(2000);
    
    if (consoleErrors.length === 0) {
      console.log('✅ No console errors found');
      testResults.passed++;
    } else {
      console.log(`❌ Found ${consoleErrors.length} console errors:`);
      consoleErrors.forEach(error => console.log(`   - ${error}`));
      testResults.failed++;
      testResults.errors.push(`Console errors: ${consoleErrors.join(', ')}`);
    }

  } catch (error) {
    console.log('❌ Critical error during testing:', error.message);
    testResults.failed++;
    testResults.errors.push(`Critical error: ${error.message}`);
  } finally {
    await browser.close();
  }

  // Test Results Summary
  console.log('\n📊 TEST RESULTS SUMMARY');
  console.log('========================');
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);
  
  if (testResults.errors.length > 0) {
    console.log('\n🚨 ERRORS FOUND:');
    testResults.errors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
  }

  return testResults;
}

runE2ETest().catch(console.error);
