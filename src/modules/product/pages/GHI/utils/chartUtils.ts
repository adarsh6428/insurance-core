/**
 * Chart Utilities for GHI Analytics
 * Shared colors, formatters, and helpers for recharts-based chart components.
 */

export const CHART_COLORS = [
    '#3B82F6', // blue-500
    '#10B981', // emerald-500
    '#F59E0B', // amber-500
    '#EF4444', // red-500
    '#8B5CF6', // violet-500
    '#EC4899', // pink-500
    '#06B6D4', // cyan-500
    '#F97316', // orange-500
    '#14B8A6', // teal-500
    '#6366F1', // indigo-500
    '#84CC16', // lime-500
    '#A855F7', // purple-500
]

export function formatCurrencyShort(value: number): string {
    if (value >= 10_000_000) return `${(value / 10_000_000).toFixed(1)}Cr`
    if (value >= 100_000) return `${(value / 100_000).toFixed(1)}L`
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
    return value.toFixed(0)
}

export function formatPercentage(value: number, decimals = 1): string {
    return `${value.toFixed(decimals)}%`
}

export function assignColors<T extends { name: string }>(
    items: T[]
): (T & { color: string })[] {
    return items.map((item, idx) => ({
        ...item,
        color: CHART_COLORS[idx % CHART_COLORS.length],
    }))
}
