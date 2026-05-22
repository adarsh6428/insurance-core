/**
 * ProductSuggestionCards — Clean, production-grade plan comparison cards.
 *
 * White cards, typography-driven hierarchy, no colored headers/gradients.
 * Structure per card: Plan name → Coverage amount → Premium → Feature list → CTA
 */
import React, { useMemo } from 'react'
import { Button } from '@/components/ui/Button'
import {
    Sparkles,
    Check,
    AlertCircle,
    RefreshCw,
    ArrowRight,
    AlertTriangle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyShort } from '@/constants/currency'
import type { SuggestedProduct } from '@/services/quoteCalculationService'

export interface ProductSuggestionCardsProps {
    suggestions: SuggestedProduct[]
    loading: boolean
    error: string | null
    messages?: Array<{ key: string; value: string; type?: string }>
    selectedCode: string | null
    /** Map of coverage code → display name from CoverageMaster API */
    coverageNameMap?: Record<string, string>
    onSelect: (code: string) => void
    onApply: () => void
    onRetry: () => void
}

// ─── Tier labels ─────────────────────────────────────────────────────────────

const TIER_LABELS = ['Basic', 'Recommended', 'Premium']

function getTierLabel(index: number): string {
    return TIER_LABELS[Math.min(index, TIER_LABELS.length - 1)]
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Extract first numeric value from a nested calc field */
function extractFirstNumeric(val: unknown): number | null {
    if (val === undefined || val === null) return null
    if (typeof val === 'number' && val > 0) return val
    if (typeof val === 'object' && val !== null) {
        const firstVal = Object.values(val as Record<string, unknown>)[0]
        if (typeof firstVal === 'number' && firstVal > 0) return firstVal
    }
    return null
}

/**
 * Extract premium from calcoutput.
 * Handles both flat (PR.TOTALPAYABLEPREMIUM) and nested (TOTAL.TOTAL.TOTALPAYABLEPREMIUM) structures.
 */
function extractPremium(calcoutput?: Record<string, unknown>): number | null {
    if (!calcoutput) return null

    const premiumKeys = [
        'TOTALPAYABLEPREMIUM',
        'GROSSPREMIUM',
        'FINALPREMIUM',
        'TOTALPREMIUM',
        'PREMIUM_WITH_TAX',
    ]

    // Try nested first: calcoutput.TOTAL.TOTAL.KEY or calcoutput.TOTAL.PR.KEY
    const totalSection = calcoutput.TOTAL as Record<string, unknown> | undefined
    if (totalSection && typeof totalSection === 'object') {
        for (const sub of ['TOTAL', 'PR']) {
            const subData = totalSection[sub] as
                | Record<string, unknown>
                | undefined
            if (!subData || typeof subData !== 'object') continue
            for (const key of premiumKeys) {
                const result = extractFirstNumeric(subData[key])
                if (result !== null) return result
            }
        }
    }

    // Fallback flat: calcoutput.PR.KEY
    for (const section of ['PR', 'pr']) {
        const sectionData = calcoutput[section] as
            | Record<string, unknown>
            | undefined
        if (!sectionData || typeof sectionData !== 'object') continue
        for (const key of premiumKeys) {
            const result = extractFirstNumeric(sectionData[key])
            if (result !== null) return result
        }
    }

    return null
}

/** Extract sum insured from calcoutput (nested or flat) */
function extractSumInsured(
    calcoutput?: Record<string, unknown>
): number | null {
    if (!calcoutput) return null

    // Try nested: TOTAL.TOTAL.TOTALSUMINSURED or TOTAL.PR.TOTALSUMINSURED
    const totalSection = calcoutput.TOTAL as Record<string, unknown> | undefined
    if (totalSection && typeof totalSection === 'object') {
        for (const sub of ['TOTAL', 'PR']) {
            const subData = totalSection[sub] as
                | Record<string, unknown>
                | undefined
            if (!subData || typeof subData !== 'object') continue
            const result = extractFirstNumeric(subData.TOTALSUMINSURED)
            if (result !== null) return result
        }
    }

    // Try flat
    for (const section of ['PR', 'TOTAL']) {
        const sectionData = calcoutput[section] as
            | Record<string, unknown>
            | undefined
        if (!sectionData || typeof sectionData !== 'object') continue
        const result = extractFirstNumeric(sectionData.TOTALSUMINSURED)
        if (result !== null) return result
    }

    return null
}

/** Keys to skip when extracting features from calcoutput (aggregate/total keys) */
const SKIP_PREMIUM_KEYS = new Set([
    'BASEPREMIUM',
    'GROSSPREMIUM',
    'FINALPREMIUM',
    'NETPREMIUM',
    'TOTALPREMIUM',
    'TOTALPAYABLEPREMIUM',
    'ADDON_PREMIUM',
    'TOTAL_PREMIUM',
    'ADDON_LOADING',
    'HOSP_LOADING',
    'BENEFIT_LOADING',
    'ADJUSTED_RATE',
    'BASE_RATE',
    'PRODUCT_ADJ',
    'MEMBER_ADJ',
    'CO_PAY_DISCOUNT',
    'MODE_DISCOUNT',
    'TOTAL_PREM_BEFORE_TAX',
    'GST_RATE',
    'TAX_AMOUNT',
    'PREMIUM_WITH_TAX',
    'TOTALSUMINSURED',
    'TAXGROUP',
])

/** Format coverage code to title case: ROOMACC → Roomacc, PREHOSP → Prehosp */
function formatCoverageCode(code: string): string {
    return code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Extract non-zero add-on/benefit features from calcoutput for display.
 *  Uses same pattern as PremiumBreakdown: scan for _PREMIUM keys, strip suffix,
 *  look up coverage name from coverageNameMap, fallback to formatted code. */
function extractCalcFeatures(
    calcoutput: Record<string, unknown> | undefined,
    nameMap: Record<string, string>
): { label: string; value: number }[] {
    if (!calcoutput) return []

    // Get the TOTAL.PR or TOTAL.TOTAL section
    const totalSection = calcoutput.TOTAL as Record<string, unknown> | undefined
    if (!totalSection || typeof totalSection !== 'object') return []

    const prData = (totalSection.PR || totalSection.TOTAL) as
        | Record<string, unknown>
        | undefined
    if (!prData || typeof prData !== 'object') return []

    const features: { label: string; value: number }[] = []
    const premSuffixes = ['_PREMIUM', '_PREM']

    for (const key of Object.keys(prData)) {
        const upper = key.toUpperCase()
        if (SKIP_PREMIUM_KEYS.has(upper)) continue

        for (const suffix of premSuffixes) {
            if (!upper.endsWith(suffix)) continue
            const code = upper.slice(0, -suffix.length)
            if (!code) break
            const val = extractFirstNumeric(prData[key])
            if (val !== null && val > 0) {
                const label = nameMap[code] || formatCoverageCode(code)
                features.push({ label, value: val })
            }
            break
        }
    }

    return features
}

function fmtFull(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount)
}

function parseErrorMessage(raw: string): string {
    const match = raw.match(/error\s*:\s*(.+?)(?:\s*\[SuggestCode:.*\])?$/i)
    return match?.[1]?.trim() || raw
}

function fmtValue(value: string): string {
    const num = Number(value)
    if (!isNaN(num) && num >= 1000) return formatCurrencyShort(num)
    return value
}

function extractCoverage(
    details: SuggestedProduct['suggestiondetail']
): { label: string; value: string } | null {
    const si = details.find((d) =>
        /sum.?insured|sum.?assured|^SI$/i.test(d.keyword)
    )
    if (si) {
        return {
            label: si.keyworddisplay || 'Total Coverage',
            value: fmtValue(si.keywordvalue),
        }
    }
    return null
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

const SkeletonCard: React.FC<{ delay: number }> = ({ delay }) => (
    <div
        className="animate-fade-in-up"
        style={{ animationDelay: `${delay}ms` }}
    >
        <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 h-full p-6">
            <div className="absolute inset-0 -translate-x-full animate-[shimmerMove_1.5s_infinite] bg-gradient-to-r from-transparent via-white/60 dark:via-slate-700/40 to-transparent" />
            <div className="h-5 w-2/3 rounded bg-slate-100 dark:bg-slate-700/70 mb-1.5" />
            <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-slate-700/70 mb-6" />
            <div className="h-3 w-1/4 rounded bg-slate-100 dark:bg-slate-700/70 mb-2" />
            <div className="h-7 w-1/3 rounded bg-slate-100 dark:bg-slate-700/70 mb-6" />
            <div className="h-3 w-1/4 rounded bg-slate-100 dark:bg-slate-700/70 mb-2" />
            <div className="h-7 w-2/5 rounded bg-slate-100 dark:bg-slate-700/70 mb-6" />
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3 mb-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-700/70 flex-shrink-0" />
                        <div className="h-3 flex-1 rounded bg-slate-100 dark:bg-slate-700/70" />
                    </div>
                ))}
            </div>
            <div className="h-11 rounded-lg bg-slate-100 dark:bg-slate-700/70" />
        </div>
    </div>
)

// ─── Main ────────────────────────────────────────────────────────────────────

export const ProductSuggestionCards: React.FC<ProductSuggestionCardsProps> = ({
    suggestions,
    loading,
    error,
    messages,
    selectedCode,
    coverageNameMap = {},
    onSelect,
    onApply,
    onRetry,
}) => {
    const { t } = useTranslation()

    const selectedSuggestion = useMemo(
        () => suggestions.find((s) => s.suggestioncode === selectedCode),
        [suggestions, selectedCode]
    )

    const errorMessages = useMemo(() => {
        if (!messages || messages.length === 0) return []
        return messages
            .filter((m) => m.key === 'ERR_BI_CALC')
            .map((m) => parseErrorMessage(m.value))
            .filter((msg, i, arr) => arr.indexOf(msg) === i)
    }, [messages])

    if (loading) {
        return (
            <div className="space-y-4">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {t(
                        'steps.quote.findingPlans',
                        'Finding the best plans for you...'
                    )}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <SkeletonCard delay={0} />
                    <SkeletonCard delay={100} />
                    <SkeletonCard delay={200} />
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800/50 rounded-xl p-6">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 bg-red-50 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                        <AlertCircle className="w-6 h-6 text-red-500 dark:text-red-400" />
                    </div>
                    <div className="text-center max-w-lg">
                        <p className="text-sm font-medium text-red-600 dark:text-red-400">
                            {errorMessages.length > 0
                                ? errorMessages[0]
                                : error}
                        </p>
                        {errorMessages.length > 1 && (
                            <div className="mt-2 space-y-1">
                                {errorMessages.slice(1).map((msg, i) => (
                                    <p
                                        key={i}
                                        className="text-xs text-red-500/80 dark:text-red-400/70"
                                    >
                                        {msg}
                                    </p>
                                ))}
                            </div>
                        )}
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<RefreshCw />}
                        onClick={onRetry}
                        className="text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/30! hover:bg-primary-100! dark:hover:bg-primary-900/50!"
                    >
                        {t('common.retry', 'Retry')}
                    </Button>
                </div>
            </div>
        )
    }

    if (suggestions.length === 0) return null

    const recommendedIdx = suggestions.length >= 2 ? 1 : -1

    return (
        <div className="space-y-4">
            {/* Warnings */}
            {errorMessages.length > 0 && suggestions.length > 0 && (
                <div className="flex items-start gap-2.5 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-amber-700 dark:text-amber-300">
                        <span className="font-medium">
                            {t(
                                'steps.quote.calculationIssues',
                                'Some plans could not be calculated'
                            )}
                        </span>
                    </div>
                </div>
            )}

            {/* Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {suggestions.map((suggestion, index) => {
                    const isSelected =
                        selectedCode === suggestion.suggestioncode
                    const isRecommended = index === recommendedIdx
                    const calcout = suggestion.calcoutput as
                        | Record<string, unknown>
                        | undefined
                    const premium = extractPremium(calcout)
                    const sumInsured = extractSumInsured(calcout)
                    const details = suggestion.suggestiondetail || []
                    const coverage =
                        extractCoverage(details) ||
                        (sumInsured
                            ? {
                                  label: 'Sum Insured',
                                  value: formatCurrencyShort(sumInsured),
                              }
                            : null)
                    const features = details.filter(
                        (d) =>
                            d.keyworddisplay &&
                            d.keywordvalue &&
                            !/sum.?insured|sum.?assured|^SI$/i.test(d.keyword)
                    )
                    // When no suggestiondetail features, extract from calcoutput
                    const calcFeatures =
                        features.length === 0
                            ? extractCalcFeatures(calcout, coverageNameMap)
                            : []

                    return (
                        <div
                            key={suggestion.suggestioncode}
                            className="animate-fade-in-up h-full"
                            style={{ animationDelay: `${index * 80}ms` }}
                        >
                            <div
                                className={clsx(
                                    'relative rounded-xl h-full flex flex-col',
                                    'transition-all duration-200',
                                    isSelected
                                        ? 'border-2 border-primary-500 dark:border-primary-400 shadow-lg bg-white dark:bg-slate-900 cursor-pointer'
                                        : isRecommended
                                          ? 'border-2 border-primary-300 dark:border-primary-700/60 bg-primary-50/30 dark:bg-primary-950/20 hover:shadow-md cursor-pointer'
                                          : 'border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-900 hover:shadow-md cursor-pointer'
                                )}
                            >
                                <div className="p-5 flex flex-col flex-1">
                                    {/* ── Plan Name + Tier + Badge ── */}
                                    <div className="mb-4">
                                        <div className="flex items-center gap-2.5 mb-0.5">
                                            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                                                {suggestion.suggestionname ||
                                                    suggestion.suggestioncode}
                                            </h4>
                                            {isRecommended && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-600 dark:bg-primary-500 text-white whitespace-nowrap flex-shrink-0">
                                                    <Sparkles className="w-2.5 h-2.5" />
                                                    {t(
                                                        'steps.quote.bestMatch',
                                                        'Best Match'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {getTierLabel(index)}
                                        </p>
                                    </div>

                                    {/* ── Total Coverage ── */}
                                    {coverage && (
                                        <div className="mb-3">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600/80 dark:text-primary-400/80 mb-0.5">
                                                {coverage.label}
                                            </p>
                                            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                                                {coverage.value}
                                            </p>
                                        </div>
                                    )}

                                    {/* ── Annual Premium ── */}
                                    {premium !== null && (
                                        <div className="mb-4">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600/80 dark:text-primary-400/80 mb-0.5">
                                                {t(
                                                    'premium.annualPremium',
                                                    'Annual Premium'
                                                )}
                                            </p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight leading-none">
                                                    {fmtFull(premium)}
                                                </span>
                                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                                    or{' '}
                                                    {fmtFull(
                                                        Math.round(premium / 12)
                                                    )}
                                                    /mo
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* ── Divider + Features ── */}
                                    {(features.length > 0 ||
                                        calcFeatures.length > 0) && (
                                        <div className="border-t border-slate-200/80 dark:border-slate-700/60 pt-3.5 flex-1">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                                                {t(
                                                    'steps.quote.coverageIncludes',
                                                    'Coverage includes:'
                                                )}
                                            </p>
                                            <div className="space-y-2">
                                                {features.map((d) => (
                                                    <div
                                                        key={d.keyword}
                                                        className="flex items-start gap-2"
                                                    >
                                                        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0 mt-px">
                                                            <Check
                                                                className="w-3 h-3 text-emerald-600 dark:text-emerald-400"
                                                                strokeWidth={
                                                                    2.5
                                                                }
                                                            />
                                                        </div>
                                                        <span className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
                                                            {d.keyworddisplay ||
                                                                d.keyword}{' '}
                                                            –{' '}
                                                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                                {fmtValue(
                                                                    d.keywordvalue
                                                                )}
                                                            </span>
                                                        </span>
                                                    </div>
                                                ))}
                                                {calcFeatures.map((f) => (
                                                    <div
                                                        key={f.label}
                                                        className="flex items-start gap-2"
                                                    >
                                                        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0 mt-px">
                                                            <Check
                                                                className="w-3 h-3 text-emerald-600 dark:text-emerald-400"
                                                                strokeWidth={
                                                                    2.5
                                                                }
                                                            />
                                                        </div>
                                                        <span className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
                                                            {f.label} –{' '}
                                                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                                {fmtFull(
                                                                    f.value
                                                                )}
                                                            </span>
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* ── CTA Button — single click selects + applies ── */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onSelect(suggestion.suggestioncode)
                                        }
                                        className={clsx(
                                            'w-full mt-5 py-3 rounded-lg text-sm font-semibold transition-all duration-150',
                                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500',
                                            isSelected
                                                ? 'bg-primary-600 dark:bg-primary-500 text-white hover:bg-primary-700 dark:hover:bg-primary-400 shadow-sm'
                                                : 'border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 dark:hover:border-primary-500 dark:hover:text-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                        )}
                                    >
                                        {isSelected ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <Check className="w-4 h-4" />
                                                {t(
                                                    'steps.quote.selected',
                                                    'Selected'
                                                )}
                                            </span>
                                        ) : (
                                            t(
                                                'steps.quote.selectPackage',
                                                'Select Package'
                                            )
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

ProductSuggestionCards.displayName = 'ProductSuggestionCards'
