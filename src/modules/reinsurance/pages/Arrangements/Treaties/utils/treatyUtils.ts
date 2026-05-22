/**
 * Treaty utility functions
 */
import type { Treaty } from '@/types/reinsurance'

/**
 * Format currency value using Indian number format
 */
export const formatCurrency = (value: number, currency: string = 'INR'): string => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value)
}

/**
 * Get human-readable label for treaty type
 */
export const getTreatyTypeLabel = (treaty: Treaty): string => {
    if (treaty.treatyType === 'proportional' && treaty.proportionalType) {
        return treaty.proportionalType
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
    }
    if (treaty.treatyType === 'non_proportional' && treaty.nonProportionalType) {
        return treaty.nonProportionalType
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
    }
    return treaty.treatyType
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Get color classes for treaty type badge
 */
export const getTreatyTypeColor = (type: string): string => {
    switch (type) {
        case 'proportional':
            return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
        case 'non_proportional':
            return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
        default:
            return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
    }
}

/**
 * Get icon background color for treaty type
 */
export const getTreatyIconBgColor = (type: string): string => {
    return type === 'proportional'
        ? 'bg-blue-100 dark:bg-blue-900/30'
        : 'bg-purple-100 dark:bg-purple-900/30'
}

/**
 * Calculate total estimated premium from treaty
 */
export const calculateTotalPremium = (treaty: Treaty): { total: number; currency: string } => {
    const total = treaty.estimatedPremiums.reduce(
        (sum, ep) => sum + ep.estimatedPremium,
        0
    )
    const currency = treaty.estimatedPremiums[0]?.currency || 'INR'
    return { total, currency }
}

/**
 * Format date for display in Indian locale
 */
export const formatTreatyDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}
