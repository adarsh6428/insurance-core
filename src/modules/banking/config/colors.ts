/**
 * Centralized color configuration for Banking module
 * Use these configs instead of inline colors for consistency
 */

// Priority badge colors (for payment batches, etc.)
export const PRIORITY_COLORS: Record<
    string,
    { color: string; bg: string; border: string }
> = {
    HIGH: {
        color: 'text-rose-700 dark:text-rose-400',
        bg: 'bg-rose-100 dark:bg-rose-900/30',
        border: 'border-rose-200/60 dark:border-rose-800/40',
    },
    MEDIUM: {
        color: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        border: 'border-amber-200/60 dark:border-amber-800/40',
    },
    LOW: {
        color: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-100 dark:bg-slate-800',
        border: 'border-slate-200/60 dark:border-slate-700/40',
    },
}

// Utilization/percentage colors (for credit lines, limits, etc.)
export const UTILIZATION_COLORS = {
    high: { color: 'text-red-600 dark:text-red-400', bar: 'bg-red-500' }, // >= 80%
    medium: {
        color: 'text-amber-600 dark:text-amber-400',
        bar: 'bg-amber-500',
    }, // >= 50%
    low: {
        color: 'text-emerald-600 dark:text-emerald-400',
        bar: 'bg-emerald-500',
    }, // < 50%
}

// Dashboard metric colors
export const METRIC_COLORS: Record<
    string,
    { iconBg: string; iconColor: string }
> = {
    collections: {
        iconBg: 'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/30',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    deposits: {
        iconBg: 'bg-linear-to-br from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-800/30',
        iconColor: 'text-blue-600 dark:text-blue-400',
    },
    guarantees: {
        iconBg: 'bg-linear-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-800/30',
        iconColor: 'text-amber-600 dark:text-amber-400',
    },
    creditlines: {
        iconBg: 'bg-linear-to-br from-violet-100 to-violet-50 dark:from-violet-900/40 dark:to-violet-800/30',
        iconColor: 'text-violet-600 dark:text-violet-400',
    },
    payouts: {
        iconBg: 'bg-linear-to-br from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-800/30',
        iconColor: 'text-rose-600 dark:text-rose-400',
    },
    transactions: {
        iconBg: 'bg-linear-to-br from-slate-200 to-slate-100 dark:from-slate-700 dark:to-slate-800',
        iconColor: 'text-primary-600 dark:text-primary-400',
    },
}

// Instrument type colors (for receipts, cash deposits, etc.)
export const INSTRUMENT_COLORS: Record<string, { color: string; bg: string }> =
    {
        CASH: {
            color: 'text-emerald-600 dark:text-emerald-400',
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        },
        CHEQ: {
            color: 'text-blue-600 dark:text-blue-400',
            bg: 'bg-blue-100 dark:bg-blue-900/30',
        },
        DD: {
            color: 'text-indigo-600 dark:text-indigo-400',
            bg: 'bg-indigo-100 dark:bg-indigo-900/30',
        },
        NEFT: {
            color: 'text-violet-600 dark:text-violet-400',
            bg: 'bg-violet-100 dark:bg-violet-900/30',
        },
        EFTP: {
            color: 'text-purple-600 dark:text-purple-400',
            bg: 'bg-purple-100 dark:bg-purple-900/30',
        },
        PYGT: {
            color: 'text-pink-600 dark:text-pink-400',
            bg: 'bg-pink-100 dark:bg-pink-900/30',
        },
        BKGT: {
            color: 'text-amber-600 dark:text-amber-400',
            bg: 'bg-amber-100 dark:bg-amber-900/30',
        },
        CRLN: {
            color: 'text-cyan-600 dark:text-cyan-400',
            bg: 'bg-cyan-100 dark:bg-cyan-900/30',
        },
        CHDP: {
            color: 'text-teal-600 dark:text-teal-400',
            bg: 'bg-teal-100 dark:bg-teal-900/30',
        },
    }

// Transaction type colors
export const TRANSACTION_COLORS: Record<string, { color: string; bg: string }> =
    {
        receipt: {
            color: 'text-emerald-600 dark:text-emerald-400',
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        },
        deposit: {
            color: 'text-blue-600 dark:text-blue-400',
            bg: 'bg-blue-100 dark:bg-blue-900/30',
        },
        payout: {
            color: 'text-rose-600 dark:text-rose-400',
            bg: 'bg-rose-100 dark:bg-rose-900/30',
        },
        refund: {
            color: 'text-amber-600 dark:text-amber-400',
            bg: 'bg-amber-100 dark:bg-amber-900/30',
        },
    }

// Helper functions
export const getPriorityColor = (priority: string) =>
    PRIORITY_COLORS[priority?.toUpperCase()] || PRIORITY_COLORS.LOW

export const getUtilizationColor = (percentage: number) =>
    percentage >= 80
        ? UTILIZATION_COLORS.high
        : percentage >= 50
          ? UTILIZATION_COLORS.medium
          : UTILIZATION_COLORS.low

export const getMetricColor = (metric: string) =>
    METRIC_COLORS[metric] || METRIC_COLORS.transactions

export const getInstrumentColor = (instrument: string) =>
    INSTRUMENT_COLORS[instrument?.toUpperCase()] || INSTRUMENT_COLORS.CASH

export const getTransactionColor = (type: string) =>
    TRANSACTION_COLORS[type?.toLowerCase()] || TRANSACTION_COLORS.receipt
