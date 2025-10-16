import { useMemo } from 'react';
import { calculatePasswordStrength, getStrengthColor, getStrengthLabel } from '@/lib/password-validation';
import { cn } from '@/lib/utils';

interface PasswordStrengthMeterProps {
  password: string;
  showFeedback?: boolean;
}

export const PasswordStrengthMeter = ({ password, showFeedback = true }: PasswordStrengthMeterProps) => {
  const strength = useMemo(() => calculatePasswordStrength(password), [password]);

  if (!password) {
    return null;
  }

  return (
    <div className="space-y-2">
      {/* Strength indicator bars */}
      <div className="flex gap-1" role="progressbar" aria-valuenow={strength.score} aria-valuemin={0} aria-valuemax={4} aria-label="Wachtwoord sterkte">
        {[...Array(4)].map((_, index) => (
          <div
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-300',
              index < strength.score
                ? getStrengthColor(strength.level)
                : 'bg-gray-200 dark:bg-gray-700'
            )}
          />
        ))}
      </div>

      {/* Strength label */}
      <div className="flex items-center justify-between text-xs">
        <span className={cn(
          'font-medium',
          strength.level === 'very-weak' && 'text-destructive',
          strength.level === 'weak' && 'text-orange-600',
          strength.level === 'fair' && 'text-yellow-600',
          strength.level === 'good' && 'text-blue-600',
          strength.level === 'strong' && 'text-green-600'
        )}>
          {getStrengthLabel(strength.level)}
        </span>
      </div>

      {/* Feedback messages */}
      {showFeedback && strength.feedback.length > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground" role="list" aria-label="Wachtwoord vereisten">
          {strength.feedback.map((message, index) => (
            <li key={index} className={cn(
              'flex items-start gap-1',
              message.startsWith('✓') && 'text-green-600 dark:text-green-500'
            )}>
              {message.startsWith('✓') ? (
                <span className="flex-shrink-0">✓</span>
              ) : (
                <span className="flex-shrink-0">•</span>
              )}
              <span>{message.replace('✓ ', '')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
