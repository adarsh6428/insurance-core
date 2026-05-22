import { FileText, Shield, AlertTriangle } from 'lucide-react'
import type { TermType } from '../../types/termsAndConditions.types'
import type { TermTypeConfig, TermListView } from './types'

export const VIEW_OPTIONS: {
    value: TermListView
    labelKey: string
    fallback: string
}[] = [
    {
        value: 'all',
        labelKey: 'config.termsConditions.viewAll',
        fallback: 'All T&C',
    },
    {
        value: 'lob',
        labelKey: 'config.termsConditions.viewLob',
        fallback: 'LOB',
    },
    {
        value: 'product',
        labelKey: 'config.termsConditions.viewProduct',
        fallback: 'Product',
    },
]

export const TERM_TYPE_CONFIG: Record<TermType, TermTypeConfig> = {
    CLAUSE: {
        icon: FileText,
        sectionVariant: 'blue',
        badgeVariant: 'info',
        statIconBg: 'bg-blue-100 dark:bg-blue-900/30',
        statIconColor: 'text-blue-600 dark:text-blue-400',
        accentBorderLeft: 'border-l-blue-400 dark:border-l-blue-500',
        labelKey: 'config.termsConditions.clauses',
        fallback: 'Clauses',
        addLabelKey: 'config.termsConditions.addClause',
        addFallback: 'Add Clause',
    },
    EXCLUSION: {
        icon: AlertTriangle,
        sectionVariant: 'amber',
        badgeVariant: 'warning',
        statIconBg: 'bg-amber-100 dark:bg-amber-900/30',
        statIconColor: 'text-amber-600 dark:text-amber-400',
        accentBorderLeft: 'border-l-amber-400 dark:border-l-amber-500',
        labelKey: 'config.termsConditions.exclusions',
        fallback: 'Exclusions',
        addLabelKey: 'config.termsConditions.addExclusion',
        addFallback: 'Add Exclusion',
    },
    WARRANTY: {
        icon: Shield,
        sectionVariant: 'emerald',
        badgeVariant: 'success',
        statIconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
        statIconColor: 'text-emerald-600 dark:text-emerald-400',
        accentBorderLeft: 'border-l-emerald-400 dark:border-l-emerald-500',
        labelKey: 'config.termsConditions.warranties',
        fallback: 'Warranties',
        addLabelKey: 'config.termsConditions.addWarranty',
        addFallback: 'Add Warranty',
    },
}

export const TERM_TYPE_ORDER: TermType[] = ['CLAUSE', 'EXCLUSION', 'WARRANTY']

/** Grid column templates shared by TermColumnHeader and TermRow */
export const GRID_COLS = {
    default: 'grid-cols-[72px_minmax(0,480px)_80px_48px_140px_140px_56px]',
    lobProduct: 'grid-cols-[72px_1fr_80px_80px_48px_140px_56px]',
} as const

export const VARIANT_COLORS = {
    blue: {
        bg: 'bg-blue-50/60 dark:bg-blue-950/20',
        border: 'border-blue-100 dark:border-blue-900/30',
        icon: 'text-blue-500 dark:text-blue-400',
        text: 'text-blue-700 dark:text-blue-300',
        count: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300',
    },
    amber: {
        bg: 'bg-amber-50/60 dark:bg-amber-950/20',
        border: 'border-amber-100 dark:border-amber-900/30',
        icon: 'text-amber-500 dark:text-amber-400',
        text: 'text-amber-700 dark:text-amber-300',
        count: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
    },
    emerald: {
        bg: 'bg-emerald-50/60 dark:bg-emerald-950/20',
        border: 'border-emerald-100 dark:border-emerald-900/30',
        icon: 'text-emerald-500 dark:text-emerald-400',
        text: 'text-emerald-700 dark:text-emerald-300',
        count: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    },
    purple: {
        bg: 'bg-purple-50/60 dark:bg-purple-950/20',
        border: 'border-purple-100 dark:border-purple-900/30',
        icon: 'text-purple-500 dark:text-purple-400',
        text: 'text-purple-700 dark:text-purple-300',
        count: 'bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300',
    },
} as const
