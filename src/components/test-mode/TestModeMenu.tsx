/**
 * Test Mode Menu Component
 *
 * Provides a dropdown menu for test mode controls in the app header
 */

import { useState } from 'react';
import { FlaskConical, Play, Square, RotateCcw, Info } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  isTestModeEnabled,
  enableTestMode,
  disableTestMode,
  resetWorkflowState,
  getTestModeStatus,
  isProduction
} from '@/lib/test-mode';
import { useToast } from '@/hooks/use-toast';

export const TestModeMenu = () => {
  const [testMode, setTestMode] = useState(isTestModeEnabled());
  const { toast } = useToast();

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

  const handleReset = () => {
    resetWorkflowState();
    toast({
      title: 'Workflow Reset',
      description: 'Begin opnieuw bij stap 1',
    });
  };

  const handleShowInfo = () => {
    const status = getTestModeStatus();
    toast({
      title: 'Test Mode Info',
      description: `Status: ${status.enabled ? 'Actief' : 'Inactief'}${status.enabled ? ` (${status.source})` : ''}`,
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={testMode ? 'border-orange-500 bg-orange-500/10' : ''}
        >
          <FlaskConical className="mr-2 h-4 w-4" />
          Test Mode
          {testMode && (
            <Badge variant="default" className="ml-2 h-4 px-1 text-[10px]">
              ON
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex items-center justify-between">
          Test Mode
          {testMode && (
            <Badge variant="default" className="text-[10px]">
              Actief
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleToggle}>
          {testMode ? (
            <>
              <Square className="mr-2 h-4 w-4" />
              Stop Test Mode
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Start Test Mode
            </>
          )}
        </DropdownMenuItem>

        {testMode && (
          <>
            <DropdownMenuItem onClick={handleReset}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset Workflow
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={handleShowInfo}>
              <Info className="mr-2 h-4 w-4" />
              Toon Info
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <div className="px-2 py-1.5 text-xs text-muted-foreground">
          {testMode ? (
            <>
              ✅ Auth bypass actief<br />
              🔄 Auto-transitions enabled<br />
              🧪 Test users geladen
            </>
          ) : (
            <>
              Klik "Start Test Mode" om te beginnen
            </>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
