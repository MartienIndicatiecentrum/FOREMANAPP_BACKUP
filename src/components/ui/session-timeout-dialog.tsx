import { useEffect, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SessionTimeoutDialogProps {
  open: boolean;
  timeRemaining: number;
  onContinue: () => void;
  onLogout: () => void;
}

export const SessionTimeoutDialog = ({
  open,
  timeRemaining,
  onContinue,
  onLogout,
}: SessionTimeoutDialogProps) => {
  const [countdown, setCountdown] = useState(timeRemaining);

  useEffect(() => {
    if (open) {
      setCountdown(timeRemaining);

      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            onLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [open, timeRemaining, onLogout]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    if (minutes > 0) {
      return `${minutes} minu${minutes !== 1 ? 'ten' : 'ut'} en ${secs} seconde${secs !== 1 ? 'n' : ''}`;
    }
    return `${secs} seconde${secs !== 1 ? 'n' : ''}`;
  };

  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sessie verloopt binnenkort</AlertDialogTitle>
          <AlertDialogDescription>
            Je bent al een tijdje inactief. Je sessie verloopt over{' '}
            <span className="font-semibold text-destructive">{formatTime(countdown)}</span>.
            <br />
            <br />
            Wil je ingelogd blijven?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction
            onClick={onLogout}
            variant="outline"
            className="mr-2"
          >
            Uitloggen
          </AlertDialogAction>
          <AlertDialogAction onClick={onContinue}>
            Blijf ingelogd
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
