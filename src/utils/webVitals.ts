/**
 * Web Vitals - Core Web Vitals monitoring and reporting
 *
 * Tracks key performance metrics:
 * - LCP (Largest Contentful Paint)
 * - FID (First Input Delay)
 * - CLS (Cumulative Layout Shift)
 * - FCP (First Contentful Paint)
 * - TTFB (Time to First Byte)
 * - INP (Interaction to Next Paint)
 *
 * Features:
 * - Automatic metric collection
 * - Console reporting for development
 * - Analytics integration ready
 * - Performance budgets with alerts
 */

export type MetricName = 'CLS' | 'FCP' | 'FID' | 'INP' | 'LCP' | 'TTFB';

export interface WebVitalsMetric {
  name: MetricName;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
  navigationType: string;
}

export type ReportHandler = (metric: WebVitalsMetric) => void;

// Performance budgets (in milliseconds, except CLS which is unitless)
const BUDGETS: Record<MetricName, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  FID: { good: 100, poor: 300 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 },
  INP: { good: 200, poor: 500 },
};

// Get rating based on value and budgets
function getRating(name: MetricName, value: number): 'good' | 'needs-improvement' | 'poor' {
  const budget = BUDGETS[name];
  if (value <= budget.good) return 'good';
  if (value <= budget.poor) return 'needs-improvement';
  return 'poor';
}

// Store for collected metrics
const collectedMetrics: Map<MetricName, WebVitalsMetric> = new Map();

// Report handlers
const reportHandlers: Set<ReportHandler> = new Set();

/**
 * Subscribe to web vitals reports
 */
export function onWebVitals(handler: ReportHandler): () => void {
  reportHandlers.add(handler);

  // Send already collected metrics to new handler
  collectedMetrics.forEach((metric) => handler(metric));

  // Return unsubscribe function
  return () => {
    reportHandlers.delete(handler);
  };
}

/**
 * Report a metric to all handlers
 */
function reportMetric(metric: WebVitalsMetric): void {
  collectedMetrics.set(metric.name, metric);
  reportHandlers.forEach((handler) => handler(metric));
}

/**
 * Console reporter for development
 */
export function consoleReporter(metric: WebVitalsMetric): void {
  const colors = {
    good: 'color: #0cce6b',
    'needs-improvement': 'color: #ffa400',
    poor: 'color: #ff4e42',
  };

  console.log(
    `%c[Web Vitals] ${metric.name}: ${metric.value.toFixed(2)} (${metric.rating})`,
    colors[metric.rating]
  );
}

/**
 * Analytics reporter - sends to your analytics endpoint
 */
export function createAnalyticsReporter(endpoint: string): ReportHandler {
  return (metric: WebVitalsMetric) => {
    const body = JSON.stringify({
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      delta: metric.delta,
      id: metric.id,
      navigationType: metric.navigationType,
      url: window.location.href,
      timestamp: Date.now(),
    });

    // Use sendBeacon for reliability
    if (navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, body);
    } else {
      fetch(endpoint, {
        method: 'POST',
        body,
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => {
        // Silently fail for analytics
      });
    }
  };
}

/**
 * Initialize web vitals collection using native APIs
 */
export function initWebVitals(): void {
  // LCP - Largest Contentful Paint
  if ('PerformanceObserver' in window) {
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as PerformanceEntry & { startTime: number };
        if (lastEntry) {
          const value = lastEntry.startTime;
          reportMetric({
            name: 'LCP',
            value,
            rating: getRating('LCP', value),
            delta: value,
            id: `lcp-${Date.now()}`,
            navigationType: getNavigationType(),
          });
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // LCP not supported
    }

    // FCP - First Contentful Paint
    try {
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcpEntry = entries.find((e) => e.name === 'first-contentful-paint');
        if (fcpEntry) {
          const value = fcpEntry.startTime;
          reportMetric({
            name: 'FCP',
            value,
            rating: getRating('FCP', value),
            delta: value,
            id: `fcp-${Date.now()}`,
            navigationType: getNavigationType(),
          });
        }
      });
      fcpObserver.observe({ type: 'paint', buffered: true });
    } catch {
      // FCP not supported
    }

    // CLS - Cumulative Layout Shift
    try {
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; value: number })[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        reportMetric({
          name: 'CLS',
          value: clsValue,
          rating: getRating('CLS', clsValue),
          delta: clsValue,
          id: `cls-${Date.now()}`,
          navigationType: getNavigationType(),
        });
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    } catch {
      // CLS not supported
    }

    // FID - First Input Delay
    try {
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries() as (PerformanceEntry & { processingStart: number; startTime: number })[];
        const firstEntry = entries[0];
        if (firstEntry) {
          const value = firstEntry.processingStart - firstEntry.startTime;
          reportMetric({
            name: 'FID',
            value,
            rating: getRating('FID', value),
            delta: value,
            id: `fid-${Date.now()}`,
            navigationType: getNavigationType(),
          });
        }
      });
      fidObserver.observe({ type: 'first-input', buffered: true });
    } catch {
      // FID not supported
    }
  }

  // TTFB - Time to First Byte
  const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  if (navigationEntry) {
    const value = navigationEntry.responseStart - navigationEntry.requestStart;
    reportMetric({
      name: 'TTFB',
      value,
      rating: getRating('TTFB', value),
      delta: value,
      id: `ttfb-${Date.now()}`,
      navigationType: getNavigationType(),
    });
  }
}

/**
 * Get navigation type
 */
function getNavigationType(): string {
  const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  return navEntry?.type || 'navigate';
}

/**
 * Get all collected metrics
 */
export function getCollectedMetrics(): Map<MetricName, WebVitalsMetric> {
  return new Map(collectedMetrics);
}

/**
 * Get performance summary
 */
export function getPerformanceSummary(): {
  overall: 'good' | 'needs-improvement' | 'poor';
  metrics: Record<MetricName, WebVitalsMetric | undefined>;
} {
  const metrics: Record<MetricName, WebVitalsMetric | undefined> = {
    LCP: collectedMetrics.get('LCP'),
    FID: collectedMetrics.get('FID'),
    CLS: collectedMetrics.get('CLS'),
    FCP: collectedMetrics.get('FCP'),
    TTFB: collectedMetrics.get('TTFB'),
    INP: collectedMetrics.get('INP'),
  };

  // Calculate overall rating (poor if any metric is poor, etc.)
  const ratings = Object.values(metrics)
    .filter((m): m is WebVitalsMetric => m !== undefined)
    .map((m) => m.rating);

  let overall: 'good' | 'needs-improvement' | 'poor' = 'good';
  if (ratings.includes('poor')) {
    overall = 'poor';
  } else if (ratings.includes('needs-improvement')) {
    overall = 'needs-improvement';
  }

  return { overall, metrics };
}

export default {
  initWebVitals,
  onWebVitals,
  consoleReporter,
  createAnalyticsReporter,
  getCollectedMetrics,
  getPerformanceSummary,
};
