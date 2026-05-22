import { FileText, Shield, AlertTriangle } from 'lucide-react'
import type { TermType } from '@/types/TermsAndConditions.types'

/** Default section definitions for T&C types */
export const TERM_SECTION_TYPES: TermType[] = [
    'CLAUSE',
    'WARRANTY',
    'EXCLUSION',
]
export const TERM_SECTION_KEYS: Record<
    TermType,
    { key: string; fallback: string }
> = {
    CLAUSE: {
        key: 'termsAndConditions.sections.clauses',
        fallback: 'Clauses Applicable',
    },
    WARRANTY: {
        key: 'termsAndConditions.sections.warranties',
        fallback: 'Warranties Applicable',
    },
    EXCLUSION: {
        key: 'termsAndConditions.sections.exclusions',
        fallback: 'Exclusions Applicable',
    },
}

// Translation key maps — hoisted to module scope to avoid re-allocation on every render
export const MODAL_TITLE_KEYS: Record<
    TermType,
    {
        addKey: string
        addFallback: string
        chooseKey: string
        chooseFallback: string
    }
> = {
    CLAUSE: {
        addKey: 'termsAndConditions.addOrChooseClause',
        addFallback: 'Add or Choose Clause',
        chooseKey: 'termsAndConditions.chooseClause',
        chooseFallback: 'Choose Clause',
    },
    WARRANTY: {
        addKey: 'termsAndConditions.addOrChooseWarranty',
        addFallback: 'Add or Choose Warranty',
        chooseKey: 'termsAndConditions.chooseWarranty',
        chooseFallback: 'Choose Warranty',
    },
    EXCLUSION: {
        addKey: 'termsAndConditions.addOrChooseExclusion',
        addFallback: 'Add or Choose Exclusion',
        chooseKey: 'termsAndConditions.chooseExclusion',
        chooseFallback: 'Choose Exclusion',
    },
}

// Section config for icons and accent colors with professional fintech styling
// NOTE: All class strings must be full static strings — Tailwind JIT can't detect dynamic interpolation
export const SECTION_CONFIG: Record<
    string,
    {
        icon: typeof FileText
        variant: 'blue' | 'emerald' | 'amber'
        gradientFrom: string
        gradientTo: string
        lightBg: string
        iconRing: string
        badge: string
        bar: string
        barDark: string
        emptyBg: string
        iconColor: string
        emptyIconColor: string
        emptyBorder: string
    }
> = {
    CLAUSE: {
        icon: FileText,
        variant: 'blue',
        gradientFrom: 'from-blue-500',
        gradientTo: 'to-blue-600',
        lightBg: 'bg-blue-50 dark:bg-slate-800',
        iconRing: 'ring-blue-100 dark:ring-slate-700',
        badge: 'bg-blue-100 text-blue-700 dark:bg-slate-700 dark:text-blue-300',
        bar: 'from-blue-500 via-blue-400 to-blue-500/60',
        barDark: 'dark:from-slate-700 dark:via-slate-600 dark:to-slate-800',
        emptyBg: 'bg-blue-50/50 dark:bg-slate-800',
        iconColor: 'text-blue-600 dark:text-blue-400',
        emptyIconColor: 'text-blue-600 dark:text-blue-400',
        emptyBorder: 'border-blue-200/60 dark:border-blue-800/40',
    },
    WARRANTY: {
        icon: Shield,
        variant: 'emerald',
        gradientFrom: 'from-emerald-500',
        gradientTo: 'to-emerald-600',
        lightBg: 'bg-emerald-50 dark:bg-slate-800',
        iconRing: 'ring-emerald-100 dark:ring-slate-700',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-slate-700 dark:text-emerald-300',
        bar: 'from-emerald-500 via-emerald-400 to-emerald-500/60',
        barDark: 'dark:from-slate-700 dark:via-slate-600 dark:to-slate-800',
        emptyBg: 'bg-emerald-50/50 dark:bg-slate-800',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        emptyIconColor: 'text-emerald-600 dark:text-emerald-400',
        emptyBorder: 'border-emerald-200/60 dark:border-emerald-800/40',
    },
    EXCLUSION: {
        icon: AlertTriangle,
        variant: 'amber',
        gradientFrom: 'from-amber-500',
        gradientTo: 'to-amber-600',
        lightBg: 'bg-amber-50 dark:bg-slate-800',
        iconRing: 'ring-amber-100 dark:ring-slate-700',
        badge: 'bg-amber-100 text-amber-700 dark:bg-slate-700 dark:text-amber-300',
        bar: 'from-amber-500 via-amber-400 to-amber-500/60',
        barDark: 'dark:from-slate-700 dark:via-slate-600 dark:to-slate-800',
        emptyBg: 'bg-amber-50/50 dark:bg-slate-800',
        iconColor: 'text-amber-600 dark:text-amber-400',
        emptyIconColor: 'text-amber-600 dark:text-amber-400',
        emptyBorder: 'border-amber-200/60 dark:border-amber-800/40',
    },
}

export const EMPTY_MESSAGE_KEYS: Record<
    TermType,
    { key: string; fallback: string }
> = {
    CLAUSE: {
        key: 'termsAndConditions.emptyState.clauses',
        fallback: 'No clauses added yet',
    },
    WARRANTY: {
        key: 'termsAndConditions.emptyState.warranties',
        fallback: 'No warranties added yet',
    },
    EXCLUSION: {
        key: 'termsAndConditions.emptyState.exclusions',
        fallback: 'No exclusions added yet',
    },
}
