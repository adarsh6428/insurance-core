/**
 * Production-Safe Logger Utility
 *
 * Only logs in development mode. Completely silent in production.
 * Provides structured logging with categories and consistent formatting.
 *
 * Usage:
 *   logger.debug('MyComponent', 'Initializing', { data });
 *   logger.info('API', 'Request completed');
 *   logger.warn('Form', 'Validation failed', errors);
 *   logger.error('Storage', 'Failed to save', error);
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LoggerConfig {
  /** Enable logging (defaults to DEV mode) */
  enabled: boolean;
  /** Minimum log level */
  minLevel: LogLevel;
  /** Include timestamp in logs */
  includeTimestamp: boolean;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const config: LoggerConfig = {
  enabled: import.meta.env.DEV,
  minLevel: 'debug',
  includeTimestamp: true,
};

/**
 * Format log prefix with category and optional timestamp
 */
function formatPrefix(category: string, level: LogLevel): string {
  const levelIndicator = level.toUpperCase().padEnd(5);
  const timestamp = config.includeTimestamp
    ? new Date().toISOString().slice(11, 23)
    : '';

  return timestamp
    ? `[${timestamp}] [${levelIndicator}] [${category}]`
    : `[${levelIndicator}] [${category}]`;
}

/**
 * Check if logging should occur for the given level
 */
function shouldLog(level: LogLevel): boolean {
  if (!config.enabled) return false;
  return LOG_LEVELS[level] >= LOG_LEVELS[config.minLevel];
}

/**
 * Logger object with level-specific methods
 */
export const logger = {
  /**
   * Debug level - verbose development logs
   */
  debug: (category: string, message: string, ...args: unknown[]): void => {
    if (shouldLog('debug')) {
      console.log(formatPrefix(category, 'debug'), message, ...args);
    }
  },

  /**
   * Info level - general information
   */
  info: (category: string, message: string, ...args: unknown[]): void => {
    if (shouldLog('info')) {
      console.info(formatPrefix(category, 'info'), message, ...args);
    }
  },

  /**
   * Warning level - potential issues
   */
  warn: (category: string, message: string, ...args: unknown[]): void => {
    if (shouldLog('warn')) {
      console.warn(formatPrefix(category, 'warn'), message, ...args);
    }
  },

  /**
   * Error level - errors and failures
   */
  error: (category: string, message: string, ...args: unknown[]): void => {
    if (shouldLog('error')) {
      console.error(formatPrefix(category, 'error'), message, ...args);
    }
  },

  /**
   * Group related logs together
   */
  group: (category: string, label: string, fn: () => void): void => {
    if (!config.enabled) return;
    console.groupCollapsed(formatPrefix(category, 'debug'), label);
    fn();
    console.groupEnd();
  },

  /**
   * Log timing for performance analysis
   */
  time: (label: string): (() => void) => {
    if (!config.enabled) return () => {};
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      console.log(`[PERF] ${label}: ${duration.toFixed(2)}ms`);
    };
  },

  /**
   * Table output for arrays/objects
   */
  table: (category: string, data: unknown): void => {
    if (!config.enabled) return;
    console.log(formatPrefix(category, 'debug'), 'Table data:');
    console.table(data);
  },

  /**
   * Configure logger settings
   */
  configure: (options: Partial<LoggerConfig>): void => {
    Object.assign(config, options);
  },

  /**
   * Check if logging is enabled
   */
  isEnabled: (): boolean => config.enabled,
};

// Export default for convenience
export default logger;
