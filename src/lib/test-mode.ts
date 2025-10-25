/**
 * Test Mode Configuration
 *
 * Enables automatic workflow testing without authentication
 * WARNING: Should ONLY be used in development/testing environments
 */

// Check if test mode is enabled via environment variable
export const isTestModeEnabled = (): boolean => {
  // Check multiple sources for test mode flag
  const envTestMode = import.meta.env.VITE_TEST_MODE === 'true';
  const urlTestMode = new URLSearchParams(window.location.search).get('testMode') === 'true';
  const localStorageTestMode = localStorage.getItem('testMode') === 'true';

  return envTestMode || urlTestMode || localStorageTestMode;
};

// Enable test mode
export const enableTestMode = () => {
  localStorage.setItem('testMode', 'true');
  console.warn('🧪 TEST MODE ENABLED - Auth bypass active');
};

// Disable test mode
export const disableTestMode = () => {
  localStorage.removeItem('testMode');
  console.log('✅ TEST MODE DISABLED');
};

// Get test mode status with debug info
export const getTestModeStatus = () => {
  const enabled = isTestModeEnabled();
  const source = enabled
    ? (import.meta.env.VITE_TEST_MODE === 'true' ? 'env'
      : new URLSearchParams(window.location.search).get('testMode') === 'true' ? 'url'
      : 'localStorage')
    : 'disabled';

  return { enabled, source };
};

// Test user configurations for different roles
export const TEST_USERS = {
  foreman: {
    id: 'test-foreman-id',
    email: 'test.foreman@voormanapp.test',
    role: 'FOREMAN',
    full_name: 'Test Voorman'
  },
  office: {
    id: 'test-office-id',
    email: 'test.office@voormanapp.test',
    role: 'OFFICE',
    full_name: 'Test Kantoor'
  },
  admin: {
    id: 'test-admin-id',
    email: 'test.admin@voormanapp.test',
    role: 'ADMIN',
    full_name: 'Test Admin'
  },
  client: {
    id: 'test-client-id',
    email: 'test.client@voormanapp.test',
    company_name: 'Test Klant BV'
  }
} as const;

// Auto-transition delays (in milliseconds)
export const TEST_MODE_DELAYS = {
  formSubmit: 2000,      // 2 seconds after form is filled
  statusCheck: 1000,     // 1 second to check status
  navigation: 1500,      // 1.5 seconds before auto-navigation
  approval: 2000,        // 2 seconds before auto-approval
  notification: 500      // 0.5 seconds for toast notifications
} as const;

// Test mode workflow state
export interface TestModeWorkflowState {
  currentStep: 'timesheet' | 'office-approval' | 'statement' | 'workorder' | 'client-approval' | 'complete';
  autoProgress: boolean;
  timesheetId?: string;
  statementId?: string;
  workOrderId?: string;
}

// Get or initialize workflow state
export const getWorkflowState = (): TestModeWorkflowState => {
  const stored = localStorage.getItem('testModeWorkflow');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { currentStep: 'timesheet', autoProgress: true };
    }
  }
  return { currentStep: 'timesheet', autoProgress: true };
};

// Update workflow state
export const updateWorkflowState = (updates: Partial<TestModeWorkflowState>) => {
  const current = getWorkflowState();
  const updated = { ...current, ...updates };
  localStorage.setItem('testModeWorkflow', JSON.stringify(updated));
  console.log('🧪 Workflow state updated:', updated);
  return updated;
};

// Reset workflow state
export const resetWorkflowState = () => {
  localStorage.removeItem('testModeWorkflow');
  console.log('🧪 Workflow state reset');
};

// Check if running in production
export const isProduction = (): boolean => {
  // Allow test mode on Netlify for testing purposes
  if (window.location.hostname.includes('netlify.app')) {
    return false;
  }
  return import.meta.env.PROD || window.location.hostname === 'voormanapp.com';
};

// Safety check - prevent test mode in production
export const safeTestModeCheck = (): boolean => {
  if (isProduction()) {
    console.error('❌ TEST MODE cannot be enabled in production!');
    disableTestMode();
    return false;
  }
  return isTestModeEnabled();
};
