/**
 * Session Monitoring and Idle Timeout Detection
 * Implements automatic logout after period of inactivity
 */

export interface SessionConfig {
  idleTimeout: number; // milliseconds of inactivity before logout
  warningTime: number; // milliseconds before timeout to show warning
  checkInterval: number; // how often to check for inactivity (milliseconds)
}

export interface SessionState {
  lastActivity: number;
  isIdle: boolean;
  showWarning: boolean;
  timeUntilLogout: number; // seconds
}

// Default configuration: 30 minutes idle timeout, 5 minute warning
const DEFAULT_CONFIG: SessionConfig = {
  idleTimeout: 30 * 60 * 1000, // 30 minutes
  warningTime: 5 * 60 * 1000, // 5 minutes
  checkInterval: 60 * 1000, // Check every minute
};

// Events that count as user activity
const ACTIVITY_EVENTS = [
  'mousedown',
  'mousemove',
  'keypress',
  'scroll',
  'touchstart',
  'click',
];

class SessionMonitor {
  private lastActivity: number;
  private idleCheckInterval: number | null = null;
  private config: SessionConfig;
  private onIdleCallback: (() => void) | null = null;
  private onWarningCallback: ((timeRemaining: number) => void) | null = null;
  private onActivityCallback: (() => void) | null = null;

  constructor(config: Partial<SessionConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.lastActivity = Date.now();
  }

  /**
   * Start monitoring user activity
   */
  start(): void {
    this.lastActivity = Date.now();
    this.setupActivityListeners();
    this.startIdleCheck();
  }

  /**
   * Stop monitoring (cleanup)
   */
  stop(): void {
    this.removeActivityListeners();
    this.stopIdleCheck();
  }

  /**
   * Reset activity timer (user is active)
   */
  resetActivity(): void {
    this.lastActivity = Date.now();
    if (this.onActivityCallback) {
      this.onActivityCallback();
    }
  }

  /**
   * Register callback for when user becomes idle
   */
  onIdle(callback: () => void): void {
    this.onIdleCallback = callback;
  }

  /**
   * Register callback for idle warning
   */
  onWarning(callback: (timeRemaining: number) => void): void {
    this.onWarningCallback = callback;
  }

  /**
   * Register callback for user activity
   */
  onActivity(callback: () => void): void {
    this.onActivityCallback = callback;
  }

  /**
   * Get current session state
   */
  getState(): SessionState {
    const now = Date.now();
    const timeSinceActivity = now - this.lastActivity;
    const timeUntilTimeout = this.config.idleTimeout - timeSinceActivity;
    const showWarning = timeUntilTimeout <= this.config.warningTime && timeUntilTimeout > 0;

    return {
      lastActivity: this.lastActivity,
      isIdle: timeSinceActivity >= this.config.idleTimeout,
      showWarning,
      timeUntilLogout: Math.max(0, Math.ceil(timeUntilTimeout / 1000)),
    };
  }

  /**
   * Format time remaining for display
   */
  formatTimeRemaining(seconds: number): string {
    if (seconds < 60) {
      return `${seconds} seconde${seconds !== 1 ? 'n' : ''}`;
    }

    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minu${minutes !== 1 ? 'ten' : 'ut'}`;
  }

  /**
   * Setup event listeners for user activity
   */
  private setupActivityListeners(): void {
    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, this.handleActivity, { passive: true });
    });
  }

  /**
   * Remove event listeners
   */
  private removeActivityListeners(): void {
    ACTIVITY_EVENTS.forEach((event) => {
      window.removeEventListener(event, this.handleActivity);
    });
  }

  /**
   * Handle user activity event
   */
  private handleActivity = (): void => {
    this.resetActivity();
  };

  /**
   * Start periodic idle check
   */
  private startIdleCheck(): void {
    this.idleCheckInterval = window.setInterval(() => {
      const state = this.getState();

      // Check if user is idle
      if (state.isIdle && this.onIdleCallback) {
        this.onIdleCallback();
        this.stop(); // Stop monitoring after idle callback
        return;
      }

      // Check if warning should be shown
      if (state.showWarning && this.onWarningCallback) {
        this.onWarningCallback(state.timeUntilLogout);
      }
    }, this.config.checkInterval);
  }

  /**
   * Stop periodic idle check
   */
  private stopIdleCheck(): void {
    if (this.idleCheckInterval !== null) {
      clearInterval(this.idleCheckInterval);
      this.idleCheckInterval = null;
    }
  }
}

// Singleton instance
let sessionMonitor: SessionMonitor | null = null;

/**
 * Get or create session monitor instance
 */
export const getSessionMonitor = (config?: Partial<SessionConfig>): SessionMonitor => {
  if (!sessionMonitor) {
    sessionMonitor = new SessionMonitor(config);
  }
  return sessionMonitor;
};

/**
 * Destroy session monitor instance
 */
export const destroySessionMonitor = (): void => {
  if (sessionMonitor) {
    sessionMonitor.stop();
    sessionMonitor = null;
  }
};
