/**
 * Workflow Navigator
 *
 * Automatically navigates between workflow pages in test mode
 * User performs actions manually, system handles navigation
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

// Workflow step configuration
export const WORKFLOW_STEPS = {
  foreman: {
    path: '/foreman',
    title: 'Stap 1: Voorman - Dagstaat indienen',
    nextStep: 'office_timesheets',
    trigger: 'timesheet_submitted',
    tab: null
  },
  office_timesheets: {
    path: '/office',
    title: 'Stap 2: Kantoor - Dagstaat goedkeuren',
    nextStep: 'office_statements',
    trigger: 'timesheet_approved',
    tab: 'timesheets'
  },
  office_statements: {
    path: '/office',
    title: 'Stap 3: Kantoor - Weekstaat genereren',
    nextStep: 'office_workorders',
    trigger: 'statement_generated',
    tab: 'statements'
  },
  office_workorders: {
    path: '/office',
    title: 'Stap 4: Kantoor - Opdrachtbon genereren',
    nextStep: 'client_approval',
    trigger: 'workorder_generated',
    tab: 'workorders'
  },
  client_approval: {
    path: '/portal',
    title: 'Stap 5: Client - Goedkeuring opdrachtbon',
    nextStep: 'complete',
    trigger: 'workorder_approved',
    tab: null
  },
  complete: {
    path: '/foreman',
    title: 'Workflow Compleet',
    nextStep: null,
    trigger: null,
    tab: null
  }
} as const;

export type WorkflowStep = keyof typeof WORKFLOW_STEPS;

// Workflow state in localStorage
interface WorkflowNavigatorState {
  enabled: boolean;
  currentStep: WorkflowStep;
  lastAction?: string;
  timestamp?: number;
  contextData?: any; // Additional context data to pass between steps
}

const STORAGE_KEY = 'workflow_navigator_state';

// Get current workflow state
export const getNavigatorState = (): WorkflowNavigatorState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { enabled: false, currentStep: 'foreman' };
    }
  }
  return { enabled: false, currentStep: 'foreman' };
};

// Update workflow state
export const updateNavigatorState = (updates: Partial<WorkflowNavigatorState>) => {
  const current = getNavigatorState();
  const updated = { ...current, ...updates, timestamp: Date.now() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

// Enable workflow navigator
export const enableWorkflowNavigator = () => {
  updateNavigatorState({ enabled: true, currentStep: 'foreman' });
  console.log('🧭 Workflow Navigator ENABLED');
  toast.success('Workflow Navigator ingeschakeld', {
    description: 'Je wordt automatisch doorgestuurd na elke stap'
  });
};

// Disable workflow navigator
export const disableWorkflowNavigator = () => {
  updateNavigatorState({ enabled: false });
  console.log('🧭 Workflow Navigator DISABLED');
};

// Reset workflow to start
export const resetWorkflowNavigator = () => {
  localStorage.removeItem(STORAGE_KEY);
  console.log('🧭 Workflow Navigator RESET');
};

/**
 * Check if user has required role for navigation
 * If userRoles is provided, use that; otherwise always return true (allow navigation)
 */
const hasRequiredRole = (requiredRole: string, userRoles?: string[]): boolean => {
  // If userRoles not provided, allow navigation (backward compatibility)
  if (!userRoles) {
    console.log('🧭 No userRoles provided, allowing navigation');
    return true;
  }

  // Check if user has the required role
  const hasRole = userRoles.includes(requiredRole);
  console.log(`🧭 Checking role "${requiredRole}":`, hasRole, '(user roles:', userRoles.join(', ') + ')');
  return hasRole;
};

/**
 * Navigate to next step in workflow
 * Call this after user completes an action
 */
export const navigateToNextStep = (
  currentStep: WorkflowStep,
  navigate: ReturnType<typeof useNavigate>,
  contextData?: any,
  userRoles?: string[]
) => {
  const state = getNavigatorState();

  if (!state.enabled) {
    console.log('🧭 Navigator disabled, skipping auto-navigation');
    return;
  }

  const stepConfig = WORKFLOW_STEPS[currentStep];
  const nextStep = stepConfig.nextStep;

  if (!nextStep || nextStep === 'complete') {
    console.log('🧭 Workflow complete!');
    toast.success('🎉 Workflow Compleet!', {
      description: 'Alle stappen zijn doorlopen'
    });
    updateNavigatorState({ currentStep: 'complete', contextData: undefined });
    return;
  }

  // Update state and navigate with context data
  const nextStepConfig = WORKFLOW_STEPS[nextStep];

  // Check if next step is client portal and user has CLIENT role
  if (nextStep === 'client_approval' && nextStepConfig.path === '/portal') {
    if (!hasRequiredRole('CLIENT', userRoles)) {
      console.log('🧭 User does not have CLIENT role, skipping navigation to /portal');
      toast.warning('Workflow navigatie overgeslagen', {
        description: 'Je account heeft geen CLIENT rol. Workflow gestopt bij kantoor stap.'
      });
      // Mark workflow as complete since we can't continue
      updateNavigatorState({ currentStep: 'complete', contextData: undefined });
      return;
    }
  }

  updateNavigatorState({ currentStep: nextStep, contextData });

  console.log(`🧭 Navigating: ${stepConfig.title} → ${nextStepConfig.title}`);
  if (contextData) {
    console.log('🧭 Context data:', contextData);
  }

  toast.info(`Navigeren naar: ${nextStepConfig.title}`, {
    description: 'Even geduld...'
  });

  // Small delay for UX (show toast before navigation)
  setTimeout(() => {
    // Navigate with state to set active tab and pass context
    const navigationState: any = {};
    if (nextStepConfig.tab) {
      navigationState.activeTab = nextStepConfig.tab;
    }
    if (contextData) {
      navigationState.workflowContext = contextData;
    }

    navigate(nextStepConfig.path, { state: navigationState });
  }, 1500);
};

/**
 * Check if we should auto-navigate based on action
 */
export const checkAutoNavigate = (
  action: string,
  currentStep: WorkflowStep,
  navigate: ReturnType<typeof useNavigate>,
  contextData?: any,
  userRoles?: string[]
) => {
  const state = getNavigatorState();

  if (!state.enabled) return;

  const stepConfig = WORKFLOW_STEPS[currentStep];

  // Check if this action triggers navigation
  if (stepConfig.trigger === action) {
    console.log(`🧭 Action "${action}" triggers navigation from ${currentStep}`);
    navigateToNextStep(currentStep, navigate, contextData, userRoles);
  }
};

/**
 * Hook for workflow navigation
 * Use in your page components
 */
export const useWorkflowNavigator = (currentStep: WorkflowStep) => {
  const navigate = useNavigate();
  const state = getNavigatorState();

  // Mark current step in state
  useEffect(() => {
    if (state.enabled && state.currentStep !== currentStep) {
      updateNavigatorState({ currentStep });
    }
  }, [currentStep, state.enabled, state.currentStep]);

  const navigateNext = () => {
    navigateToNextStep(currentStep, navigate);
  };

  const checkAction = (action: string) => {
    checkAutoNavigate(action, currentStep, navigate);
  };

  return {
    enabled: state.enabled,
    currentStep: state.currentStep,
    navigateNext,
    checkAction
  };
};
