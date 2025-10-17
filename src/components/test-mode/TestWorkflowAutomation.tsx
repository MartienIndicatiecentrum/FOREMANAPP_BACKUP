/**
 * Test Workflow Automation HOC
 *
 * Wraps components to add automatic test workflow functionality
 */

import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { safeTestModeCheck, getWorkflowState, updateWorkflowState, TEST_MODE_DELAYS } from '@/lib/test-mode';
import { wait } from '@/lib/test-data-generator';

interface AutomationConfig {
  step: string;
  autoFillDelay?: number;
  autoSubmitDelay?: number;
  onAutoFill?: () => void;
  onAutoSubmit?: () => Promise<void>;
  nextStep?: string;
  nextUrl?: string;
}

/**
 * Hook for automatic workflow progression
 */
export const useTestWorkflowAutomation = (config: AutomationConfig) => {
  const { toast } = useToast();
  const [isAutomating, setIsAutomating] = useState(false);

  useEffect(() => {
    if (!safeTestModeCheck()) return;

    const workflow = getWorkflowState();
    if (workflow.currentStep !== config.step || !workflow.autoProgress) return;
    if (isAutomating) return;

    console.log(`🧪 Starting automation for step: ${config.step}`);
    setIsAutomating(true);

    const runAutomation = async () => {
      try {
        // Step 1: Auto-fill if handler provided
        if (config.onAutoFill) {
          await wait(config.autoFillDelay || TEST_MODE_DELAYS.formSubmit);
          console.log(`🧪 Auto-filling form for ${config.step}`);
          config.onAutoFill();

          toast({
            title: '🧪 Test Mode',
            description: 'Formulier automatisch ingevuld',
          });
        }

        // Step 2: Auto-submit if handler provided
        if (config.onAutoSubmit) {
          await wait(config.autoSubmitDelay || TEST_MODE_DELAYS.formSubmit);
          console.log(`🧪 Auto-submitting for ${config.step}`);

          toast({
            title: '🧪 Test Mode',
            description: 'Automatisch indienen...',
          });

          await config.onAutoSubmit();

          // Update workflow state
          if (config.nextStep) {
            updateWorkflowState({ currentStep: config.nextStep as any });
          }

          toast({
            title: '🧪 Test Mode',
            description: `Stap "${config.step}" voltooid!`,
          });

          // Navigate to next URL if provided
          if (config.nextUrl) {
            await wait(TEST_MODE_DELAYS.navigation);
            console.log(`🧪 Navigating to ${config.nextUrl}`);
            window.location.href = config.nextUrl;
          }
        }
      } catch (error) {
        console.error(`🧪 Automation failed for ${config.step}:`, error);
        toast({
          title: '🧪 Test Mode Error',
          description: `Automatisering mislukt: ${error}`,
          variant: 'destructive',
        });
      } finally {
        setIsAutomating(false);
      }
    };

    runAutomation();
  }, [config.step, isAutomating]);

  return { isAutomating };
};

/**
 * Visual indicator for automation in progress
 */
export const AutomationIndicator = ({ step, isActive }: { step: string; isActive: boolean }) => {
  if (!safeTestModeCheck() || !isActive) return null;

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top">
      <div className="bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
        <span className="text-sm font-medium">
          🧪 Automatisering actief: {step}
        </span>
      </div>
    </div>
  );
};

/**
 * Test mode notification banner
 */
export const TestModeBanner = () => {
  if (!safeTestModeCheck()) return null;

  const workflow = getWorkflowState();

  return (
    <div className="bg-orange-500/10 border-b border-orange-500/20 py-2 px-4">
      <div className="container mx-auto flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <span className="text-orange-600 font-medium">🧪 Test Mode Actief</span>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground">
            Huidige stap: {workflow.currentStep}
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Auto-progress: {workflow.autoProgress ? '✅' : '❌'}
        </div>
      </div>
    </div>
  );
};
