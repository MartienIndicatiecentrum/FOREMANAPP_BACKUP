// Complete E2E Test Script - Updated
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
    if (title.includes('VoormanApp') || title.includes('Voorman')) {
      console.log('✅ App loaded successfully');
      testResults.passed++;
    } else {
      console.log('❌ App failed to load');
      testResults.failed++;
      testResults.errors.push('App loading failed');
    }

    // Test 2: Check if we're on login page
    console.log('\n🔐 Testing Login Page...');
    const loginForm = await page.locator('form').first();
    const loginButton = await page.locator('button[type="submit"]').first();
    
    if (await loginForm.isVisible() || await loginButton.isVisible()) {
      console.log('✅ Login form visible');
      testResults.passed++;
    } else {
      console.log('❌ Login form not visible');
      testResults.failed++;
      testResults.errors.push('Login form not visible');
    }

    // Test 3: Test Foreman Route
    console.log('\n👷 Testing Foreman Route...');
    await page.goto('http://localhost:8080/foreman');
    await page.waitForLoadState('networkidle');
    
    const foremanTitle = await page.locator('h1').first();
    if (await foremanTitle.isVisible()) {
      const titleText = await foremanTitle.textContent();
      if (titleText?.includes('Voorman App')) {
        console.log('✅ Foreman page loaded');
        testResults.passed++;
      } else {
        console.log('❌ Foreman page title incorrect');
        testResults.failed++;
        testResults.errors.push('Foreman page title incorrect');
      }
    } else {
      console.log('❌ Foreman page not loaded');
      testResults.failed++;
      testResults.errors.push('Foreman page not loaded');
    }

    // Test 4: Foreman Tabs
    console.log('\n📋 Testing Foreman Tabs...');
    const foremanTabs = ['Nieuwe Dagstaat', 'Overzicht'];
    
    for (const tab of foremanTabs) {
      try {
        const tabElement = await page.locator(`text=${tab}`).first();
        if (await tabElement.isVisible()) {
          console.log(`✅ Foreman tab "${tab}" visible`);
          testResults.passed++;
        } else {
          console.log(`❌ Foreman tab "${tab}" not visible`);
          testResults.failed++;
          testResults.errors.push(`Foreman tab "${tab}" not visible`);
        }
      } catch (error) {
        console.log(`❌ Error testing foreman tab "${tab}":`, error.message);
        testResults.failed++;
        testResults.errors.push(`Foreman tab "${tab}" error: ${error.message}`);
      }
    }

    // Test 5: Office Route
    console.log('\n🏢 Testing Office Route...');
    await page.goto('http://localhost:8080/office');
    await page.waitForLoadState('networkidle');
    
    const officeTitle = await page.locator('h1').first();
    if (await officeTitle.isVisible()) {
      const titleText = await officeTitle.textContent();
      if (titleText?.includes('Kantoorportaal')) {
        console.log('✅ Office page loaded');
        testResults.passed++;
      } else {
        console.log('❌ Office page title incorrect');
        testResults.failed++;
        testResults.errors.push('Office page title incorrect');
      }
    } else {
      console.log('❌ Office page not loaded');
      testResults.failed++;
      testResults.errors.push('Office page not loaded');
    }

    // Test 6: Office Tabs
    console.log('\n📋 Testing Office Tabs...');
    const officeTabs = ['Dashboard', 'Dagstaten', 'Goedkeuren', 'Afrekenstaten', 'Opdrachtbonnen', 'Facturatie', 'Tarieven', 'Personeel', 'Instellingen'];
    
    for (const tab of officeTabs) {
      try {
        const tabElement = await page.locator(`text=${tab}`).first();
        if (await tabElement.isVisible()) {
          console.log(`✅ Office tab "${tab}" visible`);
          testResults.passed++;
        } else {
          console.log(`❌ Office tab "${tab}" not visible`);
          testResults.failed++;
          testResults.errors.push(`Office tab "${tab}" not visible`);
        }
      } catch (error) {
        console.log(`❌ Error testing office tab "${tab}":`, error.message);
        testResults.failed++;
        testResults.errors.push(`Office tab "${tab}" error: ${error.message}`);
      }
    }

    // Test 7: Test Tab Navigation
    console.log('\n🔄 Testing Tab Navigation...');
    try {
      // Test clicking on Tarieven tab
      const tarievenTab = await page.locator('text=Tarieven').first();
      if (await tarievenTab.isVisible()) {
        await tarievenTab.click();
        await page.waitForTimeout(1000);
        
        const tarievenContent = await page.locator('text=Tarieven Beheer').first();
        if (await tarievenContent.isVisible()) {
          console.log('✅ Tarieven tab navigation works');
          testResults.passed++;
        } else {
          console.log('❌ Tarieven tab content not visible');
          testResults.failed++;
          testResults.errors.push('Tarieven tab content not visible');
        }
      } else {
        console.log('❌ Tarieven tab not clickable');
        testResults.failed++;
        testResults.errors.push('Tarieven tab not clickable');
      }
    } catch (error) {
      console.log('❌ Error testing tab navigation:', error.message);
      testResults.failed++;
      testResults.errors.push(`Tab navigation error: ${error.message}`);
    }

    // Test 8: Test Personeel Tab
    console.log('\n👥 Testing Personeel Tab...');
    try {
      const personeelTab = await page.locator('text=Personeel').first();
      if (await personeelTab.isVisible()) {
        await personeelTab.click();
        await page.waitForTimeout(1000);
        
        const personeelContent = await page.locator('text=Personeel Beheer').first();
        if (await personeelContent.isVisible()) {
          console.log('✅ Personeel tab navigation works');
          testResults.passed++;
        } else {
          console.log('❌ Personeel tab content not visible');
          testResults.failed++;
          testResults.errors.push('Personeel tab content not visible');
        }
      } else {
        console.log('❌ Personeel tab not clickable');
        testResults.failed++;
        testResults.errors.push('Personeel tab not clickable');
      }
    } catch (error) {
      console.log('❌ Error testing Personeel tab:', error.message);
      testResults.failed++;
      testResults.errors.push(`Personeel tab error: ${error.message}`);
    }

    // Test 9: Check Console Errors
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
