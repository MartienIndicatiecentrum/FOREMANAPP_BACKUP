// Complete E2E Test Script - Including Client Portal
import { chromium } from 'playwright';

async function runCompleteE2ETest() {
  console.log('🚀 Starting Complete E2E Test (Including Client Portal)\n');
  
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
    // Test 1: App Loading (Root)
    console.log('📱 Testing App Loading (Root)...');
    await page.goto('http://localhost:8081');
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

    // Test 2: Foreman Route
    console.log('\n👷 Testing Foreman Route...');
    await page.goto('http://localhost:8081/foreman');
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

    // Test 3: Foreman Tabs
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

    // Test 4: Office Route
    console.log('\n🏢 Testing Office Route...');
    await page.goto('http://localhost:8081/office');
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

    // Test 5: Office Tabs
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

    // Test 6: Client Portal Route
    console.log('\n🏪 Testing Client Portal Route...');
    await page.goto('http://localhost:8081/portal');
    await page.waitForLoadState('networkidle');
    
    const portalTitle = await page.locator('h1').first();
    if (await portalTitle.isVisible()) {
      const titleText = await portalTitle.textContent();
      if (titleText?.includes('Klantportaal') || titleText?.includes('Client Portal')) {
        console.log('✅ Client Portal page loaded');
        testResults.passed++;
      } else {
        console.log('❌ Client Portal page title incorrect');
        testResults.failed++;
        testResults.errors.push('Client Portal page title incorrect');
      }
    } else {
      console.log('❌ Client Portal page not loaded');
      testResults.failed++;
      testResults.errors.push('Client Portal page not loaded');
    }

    // Test 7: Client Portal Login Route
    console.log('\n🔐 Testing Client Portal Login Route...');
    await page.goto('http://localhost:8081/portal/login');
    await page.waitForLoadState('networkidle');
    
    const loginForm = await page.locator('form').first();
    if (await loginForm.isVisible()) {
      console.log('✅ Client Portal login form visible');
      testResults.passed++;
    } else {
      console.log('❌ Client Portal login form not visible');
      testResults.failed++;
      testResults.errors.push('Client Portal login form not visible');
    }

    // Test 8: Client Portal Register Route
    console.log('\n📝 Testing Client Portal Register Route...');
    await page.goto('http://localhost:8081/portal/register');
    await page.waitForLoadState('networkidle');
    
    const registerForm = await page.locator('form').first();
    if (await registerForm.isVisible()) {
      console.log('✅ Client Portal register form visible');
      testResults.passed++;
    } else {
      console.log('❌ Client Portal register form not visible');
      testResults.failed++;
      testResults.errors.push('Client Portal register form not visible');
    }

    // Test 9: Test Tab Navigation (Office)
    console.log('\n🔄 Testing Tab Navigation (Office)...');
    await page.goto('http://localhost:8081/office');
    await page.waitForLoadState('networkidle');
    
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

    // Test 10: Test Personeel Tab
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

    // Test 11: Test Afrekenstaten Tab
    console.log('\n📊 Testing Afrekenstaten Tab...');
    try {
      const afrekenstatenTab = await page.locator('text=Afrekenstaten').first();
      if (await afrekenstatenTab.isVisible()) {
        await afrekenstatenTab.click();
        await page.waitForTimeout(1000);
        
        const afrekenstatenContent = await page.locator('text=Afrekenstaten').first();
        if (await afrekenstatenContent.isVisible()) {
          console.log('✅ Afrekenstaten tab navigation works');
          testResults.passed++;
        } else {
          console.log('❌ Afrekenstaten tab content not visible');
          testResults.failed++;
          testResults.errors.push('Afrekenstaten tab content not visible');
        }
      } else {
        console.log('❌ Afrekenstaten tab not clickable');
        testResults.failed++;
        testResults.errors.push('Afrekenstaten tab not clickable');
      }
    } catch (error) {
      console.log('❌ Error testing Afrekenstaten tab:', error.message);
      testResults.failed++;
      testResults.errors.push(`Afrekenstaten tab error: ${error.message}`);
    }

    // Test 12: Test Instellingen Tab
    console.log('\n⚙️ Testing Instellingen Tab...');
    try {
      const instellingenTab = await page.locator('text=Instellingen').first();
      if (await instellingenTab.isVisible()) {
        await instellingenTab.click();
        await page.waitForTimeout(1000);
        
        const instellingenContent = await page.locator('text=Instellingen').first();
        if (await instellingenContent.isVisible()) {
          console.log('✅ Instellingen tab navigation works');
          testResults.passed++;
        } else {
          console.log('❌ Instellingen tab content not visible');
          testResults.failed++;
          testResults.errors.push('Instellingen tab content not visible');
        }
      } else {
        console.log('❌ Instellingen tab not clickable');
        testResults.failed++;
        testResults.errors.push('Instellingen tab not clickable');
      }
    } catch (error) {
      console.log('❌ Error testing Instellingen tab:', error.message);
      testResults.failed++;
      testResults.errors.push(`Instellingen tab error: ${error.message}`);
    }

    // Test 13: Check Console Errors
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
  console.log('\n📊 COMPLETE E2E TEST RESULTS');
  console.log('=============================');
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

runCompleteE2ETest().catch(console.error);
