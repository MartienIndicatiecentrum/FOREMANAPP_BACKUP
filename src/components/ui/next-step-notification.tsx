import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { X, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NextStepNotificationProps {
  show: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  autoHideDuration?: number;
  storageKey?: string;
}

const NextStepNotification = ({
  show,
  onClose,
  title = 'Volgende stap',
  message,
  autoHideDuration = 10000,
  storageKey = 'hide-next-step-notification',
}: NextStepNotificationProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (show) {
      // Check if user has chosen to hide this notification
      const shouldHide = localStorage.getItem(storageKey);
      if (shouldHide === 'true') {
        onClose();
        return;
      }

      // Show with animation
      setIsVisible(true);

      // Auto-hide after duration
      const timer = setTimeout(() => {
        handleClose();
      }, autoHideDuration);

      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [show, autoHideDuration, storageKey, onClose]);

  const handleClose = () => {
    if (dontShowAgain) {
      localStorage.setItem(storageKey, 'true');
    }
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 300); // Wait for fade out animation
  };

  if (!show) return null;

  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 transition-all duration-300 ease-in-out',
        isVisible
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-2 pointer-events-none'
      )}
      style={{ maxWidth: '400px' }}
    >
      <Card className="shadow-lg border-primary/20">
        <CardContent className="p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              <h4 className="font-semibold text-sm">{title}</h4>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={handleClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Message */}
          <p className="text-sm text-muted-foreground mb-4">{message}</p>

          {/* Don't show again option */}
          <div className="flex items-center space-x-2 pt-2 border-t">
            <Checkbox
              id="dont-show"
              checked={dontShowAgain}
              onCheckedChange={(checked) => setDontShowAgain(checked === true)}
            />
            <label
              htmlFor="dont-show"
              className="text-xs text-muted-foreground cursor-pointer select-none"
            >
              Niet meer tonen
            </label>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NextStepNotification;
