/**
 * Test Mode Toggle Component
 *
 * Provides UI for enabling/disabling test mode and viewing workflow state
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FlaskConical, Play, RotateCcw, AlertTriangle, Zap } from 'lucide-react';
import {
  isTestModeEnabled,
  enableTestMode,
  disableTestMode,
  getWorkflowState,
  resetWorkflowState,
  getTestModeStatus,
  isProduction
} from '@/lib/test-mode';
import { useToast } from '@/hooks/use-toast';
import { runTestWorkflow } from '@/lib/test-workflow-runner';

interface ProgressLog {
  step: string;
  message: string;
  success: boolean;
  timestamp: Date;
}

interface WorkflowStep {
  id: string;
  label: string;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
}

export const TestModeToggle = () => {
  const [testMode, setTestMode] = useState(isTestModeEnabled());
  const [workflowState, setWorkflowState] = useState(getWorkflowState());
  const [isRunning, setIsRunning] = useState(false);
  const [progressLogs, setProgressLogs] = useState<ProgressLog[]>([]);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([
    { id: 'init', label: '0. Initialiseren', status: 'pending' },
    { id: 'project', label: '1. Test Project Setup', status: 'pending' },
    { id: 'timesheet', label: '2. Dagstaat Aanmaken', status: 'pending' },
    { id: 'approval', label: '3. Kantoor Goedkeuring', status: 'pending' },
    { id: 'statement', label: '4. Afrekenstaat Genereren', status: 'pending' },
    { id: 'workorder', label: '5. Opdrachtbon Maken', status: 'pending' },
    { id: 'client', label: '6. Klant Goedkeuring', status: 'pending' },
  ]);
  const { toast } = useToast();

  // Update state when test mode changes
  useEffect(() => {
    const interval = setInterval(() => {
      setTestMode(isTestModeEnabled());
      setWorkflowState(getWorkflowState());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Don't show in production
  if (isProduction()) {
    return null;
  }

  const handleToggle = () => {
    if (testMode) {
      disableTestMode();
      resetWorkflowState();
      setTestMode(false);
      toast({
        title: 'Test Mode Uitgeschakeld',
        description: 'Normale authenticatie is nu actief',
      });
      // Reload to reset auth state
      window.location.reload();
    } else {
      enableTestMode();
      setTestMode(true);
      toast({
        title: 'Test Mode Ingeschakeld',
        description: 'Automatische workflow is nu actief',
      });
      // Reload to activate test mode
      window.location.reload();
    }
  };

  const handleResetWorkflow = () => {
    resetWorkflowState();
    setWorkflowState(getWorkflowState());
    toast({
      title: 'Workflow Reset',
      description: 'Begin opnieuw bij stap 1',
    });
  };

  const updateStepStatus = (stepId: string, status: 'in-progress' | 'completed' | 'failed') => {
    setWorkflowSteps(prev => prev.map(step => {
      if (step.id === stepId) {
        return { ...step, status };
      }
      return step;
    }));
  };

  const handleRunWorkflow = async () => {
    if (isRunning) return;

    setIsRunning(true);
    setProgressLogs([]);
    setCurrentStep('Initializing...');

    // Reset all steps to pending
    setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'pending' })));

    try {
      toast({
        title: '🧪 Workflow Gestart',
        description: 'Complete workflow wordt automatisch uitgevoerd...',
      });

      await runTestWorkflow((progress) => {
        console.log(`🧪 ${progress.step}: ${progress.message}`);

        // Update current step
        setCurrentStep(`${progress.step}: ${progress.message}`);

        // Update workflow step status
        if (progress.success) {
          // Mark current step as in-progress or completed
          if (progress.message.includes('...')) {
            updateStepStatus(progress.step, 'in-progress');
          } else if (progress.message.includes('✅') || progress.message.includes('gevonden') || progress.message.includes('aangemaakt') || progress.message.includes('ingediend') || progress.message.includes('goedgekeurd') || progress.message.includes('gegenereerd') || progress.message.includes('verzonden')) {
            updateStepStatus(progress.step, 'completed');
          }
        } else {
          updateStepStatus(progress.step, 'failed');
        }

        // Add to progress logs
        setProgressLogs(prev => [...prev, {
          step: progress.step,
          message: progress.message,
          success: progress.success,
          timestamp: new Date()
        }]);

        if (!progress.success) {
          toast({
            title: `❌ ${progress.step}`,
            description: progress.message,
            variant: 'destructive',
          });
        }
      });

      setCurrentStep('✅ Workflow Compleet!');
      toast({
        title: '🎉 Workflow Compleet!',
        description: 'Alle stappen succesvol uitgevoerd',
      });

      // Refresh workflow state
      setWorkflowState(getWorkflowState());
    } catch (error) {
      setCurrentStep('❌ Workflow Mislukt');
      // Properly extract error message from different error types
      let errorMessage = 'Onbekende fout';

      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null) {
        // Supabase error object
        errorMessage = (error as any).message || JSON.stringify(error, null, 2);
      } else if (typeof error === 'string') {
        errorMessage = error;
      }

      console.error('🧪 Workflow failed:', error);
      console.error('🧪 Error details:', {
        type: typeof error,
        isError: error instanceof Error,
        message: errorMessage,
        fullError: error
      });

      toast({
        title: '❌ Workflow Mislukt',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsRunning(false);
    }
  };

  const status = getTestModeStatus();

  return (
    <Card className="border-orange-500/50 shadow-lg">
      <CardHeader className="bg-orange-500/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-orange-500" />
            <CardTitle className="text-lg">Test Mode</CardTitle>
          </div>
          <Badge variant={testMode ? "default" : "outline"}>
            {testMode ? '🧪 Actief' : 'Inactief'}
          </Badge>
        </div>
        <CardDescription>
          Automatische workflow testing {testMode && `(${status.source})`}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6 space-y-4">
        {isProduction() && (
          <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-lg border border-destructive/50">
            <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">
              Test mode is niet beschikbaar in productie omgevingen
            </p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex gap-2">
            <Button
              onClick={handleToggle}
              variant={testMode ? "destructive" : "default"}
              className="flex-1"
              disabled={isProduction()}
            >
              <Play className="mr-2 h-4 w-4" />
              {testMode ? 'Stop Test Mode' : 'Start Test Mode'}
            </Button>

            {testMode && (
              <Button
                onClick={handleResetWorkflow}
                variant="outline"
                size="icon"
                title="Reset workflow"
                disabled={isRunning}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>

          {testMode && (
            <Button
              onClick={handleRunWorkflow}
              variant="default"
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600"
              disabled={isRunning}
            >
              <Zap className="mr-2 h-4 w-4" />
              {isRunning ? 'Workflow Loopt...' : 'Run Complete Workflow'}
            </Button>
          )}
        </div>

        {/* Workflow Steps Status */}
        {isRunning && (
          <div className="space-y-3 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-lg border-2 border-blue-300 dark:border-blue-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
                <p className="text-sm font-bold text-blue-900 dark:text-blue-100">
                  Workflow Actief
                </p>
              </div>
              <Badge variant="outline" className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                {workflowSteps.filter(s => s.status === 'completed').length}/{workflowSteps.length}
              </Badge>
            </div>

            {/* Step by step progress */}
            <div className="space-y-2">
              {workflowSteps.map((step) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 p-2 rounded transition-all ${
                    step.status === 'in-progress'
                      ? 'bg-blue-100 dark:bg-blue-900/50 border border-blue-300 dark:border-blue-700'
                      : step.status === 'completed'
                      ? 'bg-green-50 dark:bg-green-950/30'
                      : step.status === 'failed'
                      ? 'bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700'
                      : 'bg-white/50 dark:bg-gray-900/50'
                  }`}
                >
                  {/* Status Icon */}
                  <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                    {step.status === 'in-progress' && (
                      <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
                    )}
                    {step.status === 'completed' && (
                      <div className="h-5 w-5 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                    {step.status === 'failed' && (
                      <div className="h-5 w-5 bg-red-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">✗</span>
                      </div>
                    )}
                    {step.status === 'pending' && (
                      <div className="h-4 w-4 border-2 border-gray-300 dark:border-gray-600 rounded-full" />
                    )}
                  </div>

                  {/* Step Label */}
                  <p
                    className={`text-sm font-medium ${
                      step.status === 'in-progress'
                        ? 'text-blue-900 dark:text-blue-100'
                        : step.status === 'completed'
                        ? 'text-green-700 dark:text-green-300'
                        : step.status === 'failed'
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {step.label}
                  </p>

                  {/* Status Badge */}
                  {step.status === 'in-progress' && (
                    <Badge className="ml-auto bg-blue-500 text-white text-xs">
                      Bezig...
                    </Badge>
                  )}
                </div>
              ))}
            </div>

            {/* Current Action */}
            {currentStep && (
              <div className="p-3 bg-white dark:bg-gray-900 rounded-lg border-2 border-blue-300 dark:border-blue-700 shadow-sm">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Huidige actie:</p>
                <p className="text-sm text-blue-700 dark:text-blue-300 font-mono font-medium">
                  {currentStep}
                </p>
              </div>
            )}

            {progressLogs.length > 0 && (
              <div className="max-h-48 overflow-y-auto space-y-1">
                {progressLogs.map((log, index) => (
                  <div
                    key={index}
                    className={`text-xs p-2 rounded font-mono ${
                      log.success
                        ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                        : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                    }`}
                  >
                    <span className="opacity-60">
                      {log.timestamp.toLocaleTimeString()}
                    </span>
                    {' '}
                    <span className="font-semibold">[{log.step}]</span>
                    {' '}
                    {log.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Show logs after completion/failure */}
        {!isRunning && progressLogs.length > 0 && (
          <div className="space-y-2 p-3 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Workflow Logs:</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setProgressLogs([])}
                className="h-6 text-xs"
              >
                Clear
              </Button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1">
              {progressLogs.map((log, index) => (
                <div
                  key={index}
                  className={`text-xs p-2 rounded font-mono ${
                    log.success
                      ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                      : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                  }`}
                >
                  <span className="opacity-60">
                    {log.timestamp.toLocaleTimeString()}
                  </span>
                  {' '}
                  <span className="font-semibold">[{log.step}]</span>
                  {' '}
                  {log.message}
                </div>
              ))}
            </div>
          </div>
        )}

        {testMode && (
          <div className="space-y-2 p-3 bg-muted rounded-lg">
            <p className="text-sm font-medium">Workflow Status:</p>
            <div className="space-y-1.5">
              <WorkflowStep
                step="timesheet"
                label="1. Dagstaat Aanmaken"
                active={workflowState.currentStep === 'timesheet'}
                complete={workflowState.currentStep !== 'timesheet'}
              />
              <WorkflowStep
                step="office-approval"
                label="2. Kantoor Goedkeuring"
                active={workflowState.currentStep === 'office-approval'}
                complete={!['timesheet', 'office-approval'].includes(workflowState.currentStep)}
              />
              <WorkflowStep
                step="statement"
                label="3. Afrekenstaat Genereren"
                active={workflowState.currentStep === 'statement'}
                complete={!['timesheet', 'office-approval', 'statement'].includes(workflowState.currentStep)}
              />
              <WorkflowStep
                step="workorder"
                label="4. Opdrachtbon Maken"
                active={workflowState.currentStep === 'workorder'}
                complete={!['timesheet', 'office-approval', 'statement', 'workorder'].includes(workflowState.currentStep)}
              />
              <WorkflowStep
                step="client-approval"
                label="5. Klant Goedkeuring"
                active={workflowState.currentStep === 'client-approval'}
                complete={workflowState.currentStep === 'complete'}
              />
            </div>
          </div>
        )}

        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Auth bypass actief in test mode</p>
          <p>• Automatische status transitions</p>
          <p>• Auto-navigation tussen stappen</p>
          <p>• Alleen voor development/test</p>
        </div>
      </CardContent>
    </Card>
  );
};

interface WorkflowStepProps {
  step: string;
  label: string;
  active: boolean;
  complete: boolean;
}

const WorkflowStep = ({ label, active, complete }: WorkflowStepProps) => {
  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${
        complete ? 'bg-green-500' : active ? 'bg-blue-500 animate-pulse' : 'bg-muted-foreground/30'
      }`} />
      <span className={`${active ? 'font-medium text-foreground' : complete ? 'text-muted-foreground' : 'text-muted-foreground/60'}`}>
        {label}
      </span>
      {complete && <span className="text-green-500 text-xs">✓</span>}
      {active && <Badge variant="outline" className="text-xs">Actief</Badge>}
    </div>
  );
};
