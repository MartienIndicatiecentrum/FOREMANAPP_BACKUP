/**
 * Client-side rate limiting for authentication attempts
 * Prevents brute force attacks by implementing exponential backoff
 */

interface RateLimitState {
  attempts: number;
  lastAttempt: number;
  lockedUntil: number | null;
}

const STORAGE_KEY = 'auth_rate_limit';
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds
const ATTEMPT_WINDOW = 15 * 60 * 1000; // 15 minute window

// In development and test mode we should not block the user with a client-side lockout.
// This avoids situations where the backend accepts the credentials (e.g., verified via curl)
// but the frontend still prevents login due to a stale localStorage state.
const isRateLimiterDisabled = (): boolean => {
  // Vite exposes import.meta.env.DEV for dev server; also respect explicit VITE_TEST_MODE
  const testMode = (import.meta as any)?.env?.VITE_TEST_MODE;
  const isDev = (import.meta as any)?.env?.DEV;
  const isLocalhost = typeof window !== 'undefined' &&
    /localhost|127\.0\.0\.1/.test(window.location.hostname);
  return Boolean(isDev || isLocalhost || testMode === 'true');
};

/**
 * Get current rate limit state from localStorage
 */
const getRateLimitState = (): RateLimitState => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    // Silently fail if localStorage unavailable
  }

  return {
    attempts: 0,
    lastAttempt: 0,
    lockedUntil: null,
  };
};

/**
 * Save rate limit state to localStorage
 */
const saveRateLimitState = (state: RateLimitState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Silently fail if localStorage unavailable
  }
};

/**
 * Check if the user is currently locked out
 */
export const isLockedOut = (): { locked: boolean; remainingTime?: number } => {
  if (isRateLimiterDisabled()) {
    return { locked: false };
  }
  const state = getRateLimitState();
  const now = Date.now();

  if (state.lockedUntil && state.lockedUntil > now) {
    const remainingTime = Math.ceil((state.lockedUntil - now) / 1000); // seconds
    return { locked: true, remainingTime };
  }

  // Lockout expired, reset state
  if (state.lockedUntil && state.lockedUntil <= now) {
    saveRateLimitState({
      attempts: 0,
      lastAttempt: 0,
      lockedUntil: null,
    });
  }

  return { locked: false };
};

/**
 * Record a failed login attempt and check if lockout should be triggered
 */
export const recordFailedAttempt = (): {
  shouldLockout: boolean;
  attemptsRemaining: number;
  lockedUntil?: number;
} => {
  if (isRateLimiterDisabled()) {
    // No-op in dev/test to prevent accidental lockouts while debugging
    return { shouldLockout: false, attemptsRemaining: MAX_ATTEMPTS };
  }
  const state = getRateLimitState();
  const now = Date.now();

  // Reset attempts if outside the attempt window
  if (now - state.lastAttempt > ATTEMPT_WINDOW) {
    state.attempts = 0;
  }

  // Increment attempt counter
  state.attempts += 1;
  state.lastAttempt = now;

  // Check if lockout threshold reached
  if (state.attempts >= MAX_ATTEMPTS) {
    state.lockedUntil = now + LOCKOUT_DURATION;
    saveRateLimitState(state);

    return {
      shouldLockout: true,
      attemptsRemaining: 0,
      lockedUntil: state.lockedUntil,
    };
  }

  saveRateLimitState(state);

  return {
    shouldLockout: false,
    attemptsRemaining: MAX_ATTEMPTS - state.attempts,
  };
};

/**
 * Record a successful login (resets rate limit)
 */
export const recordSuccessfulLogin = (): void => {
  if (isRateLimiterDisabled()) {
    // Still clear any residual state to be safe
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    return;
  }
  saveRateLimitState({
    attempts: 0,
    lastAttempt: 0,
    lockedUntil: null,
  });
};

/**
 * Get exponential backoff delay based on attempt number
 * Returns delay in milliseconds
 */
export const getBackoffDelay = (attemptNumber: number): number => {
  // Exponential backoff: 1s, 2s, 4s, 8s, 16s
  const baseDelay = 1000; // 1 second
  const maxDelay = 16000; // 16 seconds
  const delay = baseDelay * Math.pow(2, attemptNumber - 1);
  return Math.min(delay, maxDelay);
};

/**
 * Format remaining lockout time for display
 */
export const formatLockoutTime = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds} seconde${seconds !== 1 ? 'n' : ''}`;
  }

  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minu${minutes !== 1 ? 'ten' : 'ut'}`;
};

/**
 * Get rate limit status for display
 */
export const getRateLimitStatus = (): {
  isLocked: boolean;
  attempts: number;
  attemptsRemaining: number;
  lockoutMessage?: string;
} => {
  const state = getRateLimitState();
  const { locked, remainingTime } = isLockedOut();

  if (locked && remainingTime) {
    return {
      isLocked: true,
      attempts: state.attempts,
      attemptsRemaining: 0,
      lockoutMessage: `Account tijdelijk vergrendeld. Probeer het over ${formatLockoutTime(remainingTime)} opnieuw.`,
    };
  }

  return {
    isLocked: false,
    attempts: state.attempts,
    attemptsRemaining: MAX_ATTEMPTS - state.attempts,
  };
};
