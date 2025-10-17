/**
 * Workflow Navigator Toggle
 *
 * Allows users to enable/disable automatic navigation between workflow pages
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Navigation, RefreshCw, ChevronRight } from 'lucide-react';
import {
  getNavigatorState,
  enableWorkflowNavigator,
  disableWorkflowNavigator,
  resetWorkflowNavigator,
  WORKFLOW_STEPS
} from '@/lib/workflow-navigator';
import { Badge } from '@/components/ui/badge';

export const WorkflowNavigatorToggle = () => {
  const [state, setState] = useState(getNavigatorState());

  // Update state on changes
  useEffect(() => {
    const interval = setInterval(() => {
      setState(getNavigatorState());
    }, 500);

    return () => clearInterval(interval);
  }, []);

  const handleToggle = (enabled: boolean) => {
    if (enabled) {
      enableWorkflowNavigator();
    } else {
      disableWorkflowNavigator();
    }
    setState(getNavigatorState());
  };

  const handleReset = () => {
    resetWorkflowNavigator();
    setState(getNavigatorState());
  };

  const currentStepConfig = WORKFLOW_STEPS[state.currentStep];

  return (
    <Card className="border-l-4 border-l-purple-500 bg-gradient-to-r from-purple-50/50 to-transparent">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-purple-600" />
            <CardTitle className="text-lg">Workflow Navigator</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={state.enabled}
              onCheckedChange={handleToggle}
              aria-label="Schakel Workflow Navigator in/uit"
            />
            {state.enabled && (
              <Badge variant="default" className="bg-purple-600">
                Actief
              </Badge>
            )}
          </div>
        </div>
        <CardDescription>
          {state.enabled
            ? 'Je wordt automatisch doorgestuurd na elke voltooide stap'
            : 'Schakel in voor automatische navigatie tussen stappen'
          }
        </CardDescription>
      </CardHeader>

      {state.enabled && (
        <CardContent className="space-y-3">
          <div className="rounded-lg bg-white p-3 border">
            <div className="text-sm text-muted-foreground mb-2">Huidige stap:</div>
            <div className="font-medium">{currentStepConfig.title}</div>
          </div>

          {currentStepConfig.nextStep && currentStepConfig.nextStep !== 'complete' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Volgende stap:</span>
              <ChevronRight className="h-4 w-4" />
              <span className="font-medium text-foreground">
                {WORKFLOW_STEPS[currentStepConfig.nextStep].title}
              </span>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </div>

          <div className="text-xs text-muted-foreground bg-purple-50 p-2 rounded border border-purple-200">
            💡 <strong>Tip:</strong> Voer je acties handmatig uit (formulieren invullen, knoppen klikken).
            Het systeem stuurt je automatisch door naar de volgende stap.
          </div>
        </CardContent>
      )}
    </Card>
  );
};
