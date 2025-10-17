/**
 * Test Workflow Automation Manager
 *
 * Handles automatic workflow progression in test mode
 */

import { safeTestModeCheck, getWorkflowState, updateWorkflowState, TEST_MODE_DELAYS } from './test-mode';

export interface WorkflowAutomationConfig {
  onProgress?: (step: string, message: string) => void;
  onComplete?: () => void;
  onError?: (error: string) => void;
}

/**
 * Auto-submit timesheet form after filling
 */
export const autoSubmitTimesheet = (
  submitFn: () => Promise<void>,
  config?: WorkflowAutomationConfig
): void => {
  if (!safeTestModeCheck()) return;

  const workflow = getWorkflowState();
  if (workflow.currentStep !== 'timesheet' || !workflow.autoProgress) return;

  console.log('🧪 Auto-submitting timesheet in', TEST_MODE_DELAYS.formSubmit, 'ms');

  config?.onProgress?.('timesheet', 'Dagstaat wordt automatisch ingediend...');

  setTimeout(async () => {
    try {
      await submitFn();
      updateWorkflowState({ currentStep: 'office-approval' });
      config?.onProgress?.('timesheet', 'Dagstaat ingediend! Navigeren naar kantoor...');

      // Auto-navigate to office after short delay
      setTimeout(() => {
        window.location.href = '/office';
      }, TEST_MODE_DELAYS.navigation);
    } catch (error) {
      console.error('🧪 Auto-submit failed:', error);
      config?.onError?.('Automatisch indienen mislukt');
    }
  }, TEST_MODE_DELAYS.formSubmit);
};

/**
 * Auto-approve timesheets in office view
 */
export const autoApproveTimesheets = (
  approveFn: () => Promise<void>,
  config?: WorkflowAutomationConfig
): void => {
  if (!safeTestModeCheck()) return;

  const workflow = getWorkflowState();
  if (workflow.currentStep !== 'office-approval' || !workflow.autoProgress) return;

  console.log('🧪 Auto-approving timesheets in', TEST_MODE_DELAYS.approval, 'ms');

  config?.onProgress?.('office-approval', 'Dagstaten worden automatisch goedgekeurd...');

  setTimeout(async () => {
    try {
      await approveFn();
      updateWorkflowState({ currentStep: 'statement' });
      config?.onProgress?.('office-approval', 'Dagstaten goedgekeurd! Navigeren naar afrekenstaten...');

      // Auto-navigate to statements tab
      setTimeout(() => {
        // This will be handled by the Office component
        window.dispatchEvent(new CustomEvent('test-workflow-next-step', {
          detail: { step: 'statements' }
        }));
      }, TEST_MODE_DELAYS.navigation);
    } catch (error) {
      console.error('🧪 Auto-approve failed:', error);
      config?.onError?.('Automatisch goedkeuren mislukt');
    }
  }, TEST_MODE_DELAYS.approval);
};

/**
 * Auto-generate weekly statement
 */
export const autoGenerateStatement = (
  generateFn: () => Promise<void>,
  config?: WorkflowAutomationConfig
): void => {
  if (!safeTestModeCheck()) return;

  const workflow = getWorkflowState();
  if (workflow.currentStep !== 'statement' || !workflow.autoProgress) return;

  console.log('🧪 Auto-generating statement in', TEST_MODE_DELAYS.formSubmit, 'ms');

  config?.onProgress?.('statement', 'Afrekenstaat wordt automatisch gegenereerd...');

  setTimeout(async () => {
    try {
      await generateFn();
      updateWorkflowState({ currentStep: 'workorder' });
      config?.onProgress?.('statement', 'Afrekenstaat gegenereerd! Navigeren naar opdrachtbonnen...');

      // Auto-navigate to workorders tab
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('test-workflow-next-step', {
          detail: { step: 'workorders' }
        }));
      }, TEST_MODE_DELAYS.navigation);
    } catch (error) {
      console.error('🧪 Auto-generate failed:', error);
      config?.onError?.('Automatisch genereren mislukt');
    }
  }, TEST_MODE_DELAYS.formSubmit);
};

/**
 * Auto-create and send work order
 */
export const autoCreateWorkOrder = (
  createFn: () => Promise<void>,
  config?: WorkflowAutomationConfig
): void => {
  if (!safeTestModeCheck()) return;

  const workflow = getWorkflowState();
  if (workflow.currentStep !== 'workorder' || !workflow.autoProgress) return;

  console.log('🧪 Auto-creating work order in', TEST_MODE_DELAYS.formSubmit, 'ms');

  config?.onProgress?.('workorder', 'Opdrachtbon wordt automatisch aangemaakt...');

  setTimeout(async () => {
    try {
      await createFn();
      updateWorkflowState({ currentStep: 'client-approval' });
      config?.onProgress?.('workorder', 'Opdrachtbon verzonden! Navigeren naar klantportaal...');

      // Auto-navigate to client portal after short delay
      setTimeout(() => {
        window.location.href = '/portal';
      }, TEST_MODE_DELAYS.navigation);
    } catch (error) {
      console.error('🧪 Auto-create work order failed:', error);
      config?.onError?.('Automatisch aanmaken mislukt');
    }
  }, TEST_MODE_DELAYS.formSubmit);
};

/**
 * Auto-approve work order (client)
 */
export const autoApproveWorkOrder = (
  approveFn: () => Promise<void>,
  config?: WorkflowAutomationConfig
): void => {
  if (!safeTestModeCheck()) return;

  const workflow = getWorkflowState();
  if (workflow.currentStep !== 'client-approval' || !workflow.autoProgress) return;

  console.log('🧪 Auto-approving work order in', TEST_MODE_DELAYS.approval, 'ms');

  config?.onProgress?.('client-approval', 'Opdrachtbon wordt automatisch goedgekeurd...');

  setTimeout(async () => {
    try {
      await approveFn();
      updateWorkflowState({ currentStep: 'complete' });
      config?.onProgress?.('client-approval', 'Workflow compleet! ✅');
      config?.onComplete?.();

      // Show completion message
      setTimeout(() => {
        alert('🎉 Test Workflow Compleet!\n\nDe volledige workflow is succesvol doorlopen:\n1. ✅ Dagstaat aangemaakt\n2. ✅ Kantoor goedkeuring\n3. ✅ Afrekenstaat gegenereerd\n4. ✅ Opdrachtbon verzonden\n5. ✅ Klant goedkeuring\n\nJe kunt nu de test mode resetten en opnieuw beginnen.');
      }, TEST_MODE_DELAYS.notification);
    } catch (error) {
      console.error('🧪 Auto-approve work order failed:', error);
      config?.onError?.('Automatisch goedkeuren mislukt');
    }
  }, TEST_MODE_DELAYS.approval);
};

/**
 * Check if current step should trigger automation
 */
export const shouldAutoProgress = (step: string): boolean => {
  if (!safeTestModeCheck()) return false;

  const workflow = getWorkflowState();
  return workflow.currentStep === step && workflow.autoProgress;
};

/**
 * Listen for workflow navigation events
 */
export const setupWorkflowListeners = (callback: (step: string) => void): (() => void) => {
  const handler = (event: CustomEvent) => {
    callback(event.detail.step);
  };

  window.addEventListener('test-workflow-next-step' as any, handler as EventListener);

  return () => {
    window.removeEventListener('test-workflow-next-step' as any, handler as EventListener);
  };
};
