/**
 * Password Validation Utilities
 * Implements NIST 2025 best practices for password security
 */

export interface PasswordStrength {
  score: number; // 0-4 (0=very weak, 4=very strong)
  level: 'very-weak' | 'weak' | 'fair' | 'good' | 'strong';
  feedback: string[];
  isValid: boolean;
}

export interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

const MIN_PASSWORD_LENGTH = 12;

/**
 * Check if password meets individual requirements
 */
export const checkPasswordRequirements = (password: string): PasswordRequirements => {
  return {
    minLength: password.length >= MIN_PASSWORD_LENGTH,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };
};

/**
 * Calculate password strength score and provide feedback
 */
export const calculatePasswordStrength = (password: string): PasswordStrength => {
  if (!password) {
    return {
      score: 0,
      level: 'very-weak',
      feedback: ['Voer een wachtwoord in'],
      isValid: false,
    };
  }

  const requirements = checkPasswordRequirements(password);
  const feedback: string[] = [];
  let score = 0;

  // Check minimum length (critical requirement)
  if (!requirements.minLength) {
    feedback.push(`Minimaal ${MIN_PASSWORD_LENGTH} tekens vereist`);
  } else {
    score += 1;
  }

  // Check for uppercase letters
  if (!requirements.hasUppercase) {
    feedback.push('Voeg een hoofdletter toe (A-Z)');
  } else {
    score += 1;
  }

  // Check for lowercase letters
  if (!requirements.hasLowercase) {
    feedback.push('Voeg een kleine letter toe (a-z)');
  } else {
    score += 1;
  }

  // Check for numbers
  if (!requirements.hasNumber) {
    feedback.push('Voeg een cijfer toe (0-9)');
  } else {
    score += 1;
  }

  // Check for special characters
  if (!requirements.hasSpecialChar) {
    feedback.push('Voeg een speciaal teken toe (!@#$%^&* etc.)');
  } else {
    score += 1;
  }

  // Additional strength checks for bonus points
  if (password.length >= 16) {
    score += 0.5; // Bonus for very long passwords
  }

  // Cap score at 4
  const finalScore = Math.min(Math.floor(score), 4);

  // Determine strength level
  let level: PasswordStrength['level'];
  if (finalScore === 0) {
    level = 'very-weak';
  } else if (finalScore === 1) {
    level = 'weak';
  } else if (finalScore === 2) {
    level = 'fair';
  } else if (finalScore === 3) {
    level = 'good';
  } else {
    level = 'strong';
  }

  // Add positive feedback for strong passwords
  if (score >= 5) {
    feedback.unshift('✓ Zeer sterk wachtwoord!');
  } else if (score === 4) {
    feedback.unshift('✓ Sterk wachtwoord');
  }

  // Password is valid if all critical requirements are met
  const isValid =
    requirements.minLength &&
    requirements.hasUppercase &&
    requirements.hasLowercase &&
    requirements.hasNumber &&
    requirements.hasSpecialChar;

  return {
    score: finalScore,
    level,
    feedback,
    isValid,
  };
};

/**
 * Get color for password strength indicator
 */
export const getStrengthColor = (level: PasswordStrength['level']): string => {
  switch (level) {
    case 'very-weak':
      return 'bg-destructive';
    case 'weak':
      return 'bg-orange-500';
    case 'fair':
      return 'bg-yellow-500';
    case 'good':
      return 'bg-blue-500';
    case 'strong':
      return 'bg-green-500';
    default:
      return 'bg-gray-300';
  }
};

/**
 * Get text label for password strength
 */
export const getStrengthLabel = (level: PasswordStrength['level']): string => {
  switch (level) {
    case 'very-weak':
      return 'Zeer zwak';
    case 'weak':
      return 'Zwak';
    case 'fair':
      return 'Redelijk';
    case 'good':
      return 'Goed';
    case 'strong':
      return 'Sterk';
    default:
      return '';
  }
};

/**
 * Validate password and return errors
 * @param password - Password to validate
 * @returns Array of error messages, empty if valid
 */
export const validatePassword = (password: string): string[] => {
  const strength = calculatePasswordStrength(password);

  if (strength.isValid) {
    return [];
  }

  return strength.feedback.filter(msg => !msg.startsWith('✓'));
};
