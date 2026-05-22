/**
 * Centralized color configuration for KnowledgeHub module
 * Use these configs instead of inline colors for consistency
 */

// Status badge colors - for processing status, verification status, etc.
export const STATUS_COLORS: Record<string, { color: string; bg: string }> = {
  pending: { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  queued: { color: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-700' },
  processing: { color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  completed: { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  failed: { color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },
  verified: { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  unverified: { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  active: { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  inactive: { color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-700' },
  draft: { color: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-700' },
  expired: { color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-700' },
};

// Source type badge colors - for document sources
export const SOURCE_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  text: { color: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700' },
  manual: { color: 'text-emerald-700 dark:text-emerald-300', bg: 'bg-emerald-50 dark:bg-emerald-900/30', border: 'border-emerald-200 dark:border-emerald-800' },
  code: { color: 'text-cyan-700 dark:text-cyan-300', bg: 'bg-cyan-50 dark:bg-cyan-900/30', border: 'border-cyan-200 dark:border-cyan-800' },
  skill: { color: 'text-violet-700 dark:text-violet-300', bg: 'bg-violet-50 dark:bg-violet-900/30', border: 'border-violet-200 dark:border-violet-800' },
  document: { color: 'text-blue-700 dark:text-blue-300', bg: 'bg-blue-50 dark:bg-blue-900/30', border: 'border-blue-200 dark:border-blue-800' },
  pdf: { color: 'text-red-700 dark:text-red-300', bg: 'bg-red-50 dark:bg-red-900/30', border: 'border-red-200 dark:border-red-800' },
  audio: { color: 'text-purple-700 dark:text-purple-300', bg: 'bg-purple-50 dark:bg-purple-900/30', border: 'border-purple-200 dark:border-purple-800' },
  video: { color: 'text-pink-700 dark:text-pink-300', bg: 'bg-pink-50 dark:bg-pink-900/30', border: 'border-pink-200 dark:border-pink-800' },
  web: { color: 'text-teal-700 dark:text-teal-300', bg: 'bg-teal-50 dark:bg-teal-900/30', border: 'border-teal-200 dark:border-teal-800' },
  api: { color: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-900/30', border: 'border-amber-200 dark:border-amber-800' },
};

// Content type colors for upload
export const CONTENT_TYPE_COLORS: Record<string, { gradient: string; icon: string; light: string }> = {
  text: { gradient: 'from-slate-500 to-slate-600', icon: 'text-slate-500', light: 'bg-slate-100 dark:bg-slate-800' },
  document: { gradient: 'from-blue-500 to-blue-600', icon: 'text-blue-500', light: 'bg-blue-100 dark:bg-blue-900/30' },
  audio: { gradient: 'from-purple-500 to-purple-600', icon: 'text-purple-500', light: 'bg-purple-100 dark:bg-purple-900/30' },
  video: { gradient: 'from-pink-500 to-pink-600', icon: 'text-pink-500', light: 'bg-pink-100 dark:bg-pink-900/30' },
};

// Category colors (rotating palette)
export const CATEGORY_COLORS = [
  { gradient: 'from-primary-500 to-primary-600', light: 'bg-primary-100 dark:bg-primary-900/30', text: 'text-primary-600 dark:text-primary-400' },
  { gradient: 'from-emerald-500 to-emerald-600', light: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400' },
  { gradient: 'from-amber-500 to-amber-600', light: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-600 dark:text-amber-400' },
  { gradient: 'from-rose-500 to-rose-600', light: 'bg-rose-100 dark:bg-rose-900/30', text: 'text-rose-600 dark:text-rose-400' },
  { gradient: 'from-cyan-500 to-cyan-600', light: 'bg-cyan-100 dark:bg-cyan-900/30', text: 'text-cyan-600 dark:text-cyan-400' },
  { gradient: 'from-violet-500 to-violet-600', light: 'bg-violet-100 dark:bg-violet-900/30', text: 'text-violet-600 dark:text-violet-400' },
];

// Similarity score colors
export const SIMILARITY_COLORS = {
  high: { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },    // >= 0.8
  medium: { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },          // >= 0.5
  low: { color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },                     // < 0.5
};

// Confidence score colors
export const CONFIDENCE_COLORS = {
  high: 'text-emerald-600 dark:text-emerald-400',     // >= 80%
  medium: 'text-amber-600 dark:text-amber-400',       // >= 50%
  low: 'text-red-600 dark:text-red-400',              // < 50%
};

// Metric card colors
export const METRIC_COLORS: Record<string, { gradient: string; light: string; text: string; bar: string }> = {
  primary: { gradient: 'from-primary-500 to-primary-600', light: 'bg-primary-100 dark:bg-primary-900/40', text: 'text-primary-600 dark:text-primary-400', bar: 'bg-primary-500' },
  emerald: { gradient: 'from-emerald-500 to-emerald-600', light: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' },
  amber: { gradient: 'from-amber-500 to-amber-600', light: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' },
  rose: { gradient: 'from-rose-500 to-rose-600', light: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500' },
  cyan: { gradient: 'from-cyan-500 to-cyan-600', light: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-600 dark:text-cyan-400', bar: 'bg-cyan-500' },
  violet: { gradient: 'from-violet-500 to-violet-600', light: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-600 dark:text-violet-400', bar: 'bg-violet-500' },
  slate: { gradient: 'from-slate-500 to-slate-600', light: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', bar: 'bg-slate-500' },
};

// Helper functions
export const getStatusColor = (status: string) => STATUS_COLORS[status.toLowerCase()] || STATUS_COLORS.pending;
export const getSourceColor = (source: string) => SOURCE_COLORS[source.toLowerCase()] || SOURCE_COLORS.text;
export const getCategoryColor = (index: number) => CATEGORY_COLORS[index % CATEGORY_COLORS.length];
export const getSimilarityColor = (score: number) => score >= 0.8 ? SIMILARITY_COLORS.high : score >= 0.5 ? SIMILARITY_COLORS.medium : SIMILARITY_COLORS.low;
export const getConfidenceColor = (score: number) => score >= 80 ? CONFIDENCE_COLORS.high : score >= 50 ? CONFIDENCE_COLORS.medium : CONFIDENCE_COLORS.low;
