/**
 * JSON Parsing Utilities
 * Safe JSON operations with proper error handling
 * Replaces 27+ duplicate try-catch JSON patterns
 */

/**
 * Safely parses JSON string, returns fallback on failure
 * Handles both string and already-parsed values
 */
export function safeJsonParse<T = unknown>(
  value: string | T | null | undefined,
  fallback?: T
): T {
  if (value === null || value === undefined) {
    return fallback as T;
  }

  if (typeof value !== 'string') {
    return value;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback as T;
  }
}

/**
 * Safely stringifies value, returns fallback on failure
 */
export function safeJsonStringify<T>(
  value: T,
  fallback = '{}'
): string {
  if (value === null || value === undefined) {
    return fallback;
  }

  try {
    return JSON.stringify(value);
  } catch {
    return fallback;
  }
}

/**
 * Parses JSON with a specific type, validates structure
 */
export function parseJsonAs<T>(
  value: string | null | undefined,
  validator?: (parsed: unknown) => parsed is T,
  fallback?: T
): T | undefined {
  if (!value) return fallback;

  try {
    const parsed = JSON.parse(value);
    if (validator && !validator(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Deep clones an object using JSON serialization
 * Note: Does not preserve functions, dates become strings
 */
export function jsonClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Checks if a string is valid JSON
 */
export function isValidJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
