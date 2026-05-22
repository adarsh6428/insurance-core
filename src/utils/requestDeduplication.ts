/**
 * Request Deduplication - Prevent duplicate concurrent API requests
 *
 * When multiple components request the same data simultaneously,
 * this ensures only one actual API call is made.
 *
 * Features:
 * - Automatic request deduplication
 * - Configurable cache TTL
 * - Memory-efficient cleanup
 * - Type-safe API
 */

interface PendingRequest<T> {
  promise: Promise<T>;
  timestamp: number;
}

// Store for pending requests
const pendingRequests = new Map<string, PendingRequest<unknown>>();

// Default TTL for cached responses (5 seconds)
const DEFAULT_TTL = 5000;

/**
 * Generate a cache key from request parameters
 */
export function generateCacheKey(
  url: string,
  method: string = 'GET',
  params?: Record<string, unknown>
): string {
  const sortedParams = params
    ? JSON.stringify(
        Object.keys(params)
          .sort()
          .reduce((acc, key) => {
            acc[key] = params[key];
            return acc;
          }, {} as Record<string, unknown>)
      )
    : '';

  return `${method}:${url}:${sortedParams}`;
}

/**
 * Deduplicate a request - returns existing promise if request is in flight
 */
export async function deduplicateRequest<T>(
  cacheKey: string,
  requestFn: () => Promise<T>,
  ttl: number = DEFAULT_TTL
): Promise<T> {
  const now = Date.now();

  // Check for existing pending request
  const existing = pendingRequests.get(cacheKey) as PendingRequest<T> | undefined;

  if (existing && now - existing.timestamp < ttl) {
    // Return existing promise
    return existing.promise;
  }

  // Create new request
  const promise = requestFn().finally(() => {
    // Clean up after TTL
    setTimeout(() => {
      const current = pendingRequests.get(cacheKey);
      if (current?.promise === promise) {
        pendingRequests.delete(cacheKey);
      }
    }, ttl);
  });

  // Store pending request
  pendingRequests.set(cacheKey, { promise, timestamp: now });

  return promise;
}

/**
 * Clear a specific cached request
 */
export function clearCachedRequest(cacheKey: string): void {
  pendingRequests.delete(cacheKey);
}

/**
 * Clear all cached requests
 */
export function clearAllCachedRequests(): void {
  pendingRequests.clear();
}

/**
 * Get number of pending requests (for debugging)
 */
export function getPendingRequestCount(): number {
  return pendingRequests.size;
}

/**
 * Create a deduplicated fetcher for use with SWR or React Query
 */
export function createDeduplicatedFetcher<T>(
  fetcher: (url: string) => Promise<T>,
  ttl: number = DEFAULT_TTL
) {
  return (url: string): Promise<T> => {
    const cacheKey = generateCacheKey(url);
    return deduplicateRequest(cacheKey, () => fetcher(url), ttl);
  };
}

/**
 * Higher-order function to wrap any async function with deduplication
 */
export function withDeduplication<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyGenerator: (...args: TArgs) => string,
  ttl: number = DEFAULT_TTL
) {
  return (...args: TArgs): Promise<TResult> => {
    const cacheKey = keyGenerator(...args);
    return deduplicateRequest(cacheKey, () => fn(...args), ttl);
  };
}

export default {
  generateCacheKey,
  deduplicateRequest,
  clearCachedRequest,
  clearAllCachedRequests,
  getPendingRequestCount,
  createDeduplicatedFetcher,
  withDeduplication,
};
