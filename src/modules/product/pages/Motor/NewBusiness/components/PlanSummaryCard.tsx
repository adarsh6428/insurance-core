/**
 * Plan Summary Card
 * Displays all plans as a horizontal grid of selectable cards (GHI-style).
 */
import {
    Sparkles,
    Check,
    ArrowRight,
    AlertCircle,
    RefreshCw,
    SlidersHorizontal,
} from 'lucide-react'
import { clsx } from 'clsx'
import React, { useEffect, useMemo, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

import type { IMotorSuggestionPlan, IMotorAddOn } from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

const getPRValue = (
    pr: IMotorSuggestionPlan['suggestionoutput']['calcoutput']['PR'],
    key: string
): number => (pr[key]?.['0'] as number) ?? 0

const TIER_LABELS = ['Essential', 'Standard', 'Premium']

interface IPlanSummaryCardProps {
    plans: IMotorSuggestionPlan[]
    selectedPlan: IMotorSuggestionPlan | null
    onPlanSelect: (plan: IMotorSuggestionPlan) => void
    isLoading: boolean
    hasError?: boolean
    onRetry?: () => void
    addOns: IMotorAddOn[]
    onAlaCarteSelect?: () => void
}

// ─── Shimmer Skeleton ────────────────────────────────────────────────────────

const SkeletonCard: React.FC<{ delay: number }> = ({ delay }) => (
    <div
        className="animate-fade-in-up"
        style={{ animationDelay: `${delay}ms` }}
    >
        <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 h-full p-6">
            <div className="absolute inset-0 -translate-x-full animate-[shimmerMove_1.5s_infinite] bg-gradient-to-r from-transparent via-white/60 dark:via-slate-700/40 to-transparent" />
            {/* Plan name */}
            <div className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
            {/* Tier */}
            <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800 rounded mb-5" />
            {/* Premium label */}
            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded mb-1" />
            {/* Premium value */}
            <div className="h-7 w-32 bg-slate-200 dark:bg-slate-700 rounded mb-4" />
            {/* Divider */}
            <div className="h-px bg-slate-100 dark:bg-slate-800 mb-4" />
            {/* Checklist rows */}
            <div className="space-y-2 mb-6">
                {[80, 64, 72].map((w, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
                        <div
                            className={`h-3 bg-slate-100 dark:bg-slate-800 rounded`}
                            style={{ width: `${w}%` }}
                        />
                    </div>
                ))}
            </div>
            {/* Button */}
            <div className="h-10 w-full bg-slate-200 dark:bg-slate-700 rounded-lg" />
        </div>
    </div>
)

// ─── Main Component ──────────────────────────────────────────────────────────

const PlanSummaryCard: React.FC<IPlanSummaryCardProps> = ({
    plans,
    selectedPlan,
    onPlanSelect,
    isLoading,
    hasError,
    onRetry,
    addOns,
    onAlaCarteSelect,
}) => {
    const { t } = useTranslation()
    const [isAlaCarteMode, setIsAlaCarteMode] = useState(false)
    const isAlaCarteActive = isAlaCarteMode && !selectedPlan

    const addOnNameMap = useMemo(() => {
        const map = new Map<string, string>()
        for (const a of addOns) map.set(a.addOnCode, a.addOnName)
        return map
    }, [addOns])

    // Auto-select first plan when plans load — suppressed if user explicitly chose à la carte
    useEffect(() => {
        if (plans.length > 0 && !selectedPlan && !isAlaCarteMode) {
            onPlanSelect(plans[0])
        }
    }, [plans, selectedPlan, onPlanSelect, isAlaCarteMode])

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonCard key={i} delay={i * 100} />
                ))}
            </div>
        )
    }

    if (hasError) {
        return (
            <div className="bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200 dark:border-amber-800 p-5 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                    <p className="text-sm text-amber-700 dark:text-amber-400 mb-3">
                        {t(
                            'motor.plans.loadError',
                            'Could not load plans. Please try again.'
                        )}
                    </p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {t('common.retry', 'Retry')}
                        </button>
                    )}
                </div>
            </div>
        )
    }

    if (plans.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'motor.plans.waiting',
                        'Waiting for plan recommendations...'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {plans.map((plan, idx) => {
                    const isActive =
                        plan.suggestioncode === selectedPlan?.suggestioncode
                    const isRecommended = idx === 1
                    const tierLabel =
                        TIER_LABELS[Math.min(idx, TIER_LABELS.length - 1)]

                    const pr = plan.suggestionoutput.calcoutput.PR
                    const total =
                        getPRValue(pr, 'PREMIUM_WITH_TAX') ||
                        getPRValue(pr, 'TOTAL_PAYABLE_PREM')
                    const monthly = Math.round(total / 12)
                    const addOnCodes = plan.suggestionoutput.suggestiondetail
                        .filter(
                            (d) =>
                                d.keyword.endsWith('_FLAG') &&
                                d.keywordvalue === 'Y'
                        )
                        .map((d) => d.keyword.replace('_FLAG', ''))
                    const visibleCodes = addOnCodes.slice(0, 4)
                    const hiddenCount = addOnCodes.length - 4

                    return (
                        <div
                            key={plan.suggestioncode}
                            className="animate-fade-in-up"
                            style={{ animationDelay: `${idx * 80}ms` }}
                        >
                            <div
                                className={clsx(
                                    'relative rounded-xl h-full flex flex-col transition-all duration-200',
                                    isActive
                                        ? 'border-2 border-primary-500 dark:border-primary-400 bg-primary-50/30 dark:bg-primary-950/20 shadow-lg cursor-pointer'
                                        : isRecommended
                                          ? 'border-2 border-primary-300 dark:border-primary-700/60 bg-white dark:bg-slate-900 hover:shadow-md cursor-pointer'
                                          : 'border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-900 hover:shadow-md cursor-pointer'
                                )}
                            >
                                {/* Best Match badge */}
                                {isRecommended && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                        <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold bg-primary-600 text-white shadow-sm whitespace-nowrap">
                                            <Sparkles className="w-3 h-3" />
                                            {t(
                                                'motor.plans.bestMatch',
                                                'Best Match'
                                            )}
                                        </span>
                                    </div>
                                )}

                                <div className="p-6 flex flex-col h-full">
                                    {/* Plan code + tier */}
                                    <div className="mb-4">
                                        <p className="text-sm font-bold uppercase tracking-widest text-slate-900 dark:text-slate-100">
                                            {plan.suggestioncode}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                            {tierLabel}
                                        </p>
                                    </div>

                                    {/* Annual premium */}
                                    <div className="mb-4">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600/80 dark:text-primary-400/80 mb-0.5">
                                            {t(
                                                'motor.plans.annualPremium',
                                                'Annual Premium'
                                            )}
                                        </p>
                                        <div className="flex items-baseline gap-2 flex-wrap">
                                            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                                {fmt(total)}
                                            </span>
                                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                                or {fmt(monthly)}/mo
                                            </span>
                                        </div>
                                    </div>

                                    {/* Divider */}
                                    <div className="border-t border-slate-100 dark:border-slate-700/60 mb-4" />

                                    {/* Coverage includes */}
                                    <div className="flex-1 mb-5">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                                            {t(
                                                'motor.plans.coverageIncludes',
                                                'Coverage Includes:'
                                            )}
                                        </p>
                                        {addOnCodes.length === 0 ? (
                                            <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                                                {t(
                                                    'motor.plans.baseCoverOnly',
                                                    'Base cover only'
                                                )}
                                            </p>
                                        ) : (
                                            <ul className="space-y-1.5">
                                                {visibleCodes.map((code) => (
                                                    <li
                                                        key={code}
                                                        className="flex items-center gap-2"
                                                    >
                                                        <span className="w-4 h-4 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                                                            <Check className="w-2.5 h-2.5 text-green-600 dark:text-green-400" />
                                                        </span>
                                                        <span className="text-xs text-slate-600 dark:text-slate-300 leading-tight">
                                                            {addOnNameMap.get(
                                                                code
                                                            ) ?? code}
                                                        </span>
                                                    </li>
                                                ))}
                                                {hiddenCount > 0 && (
                                                    <li className="text-xs text-slate-400 dark:text-slate-500 pl-6">
                                                        +{hiddenCount}{' '}
                                                        {t(
                                                            'motor.plans.more',
                                                            'more'
                                                        )}
                                                    </li>
                                                )}
                                            </ul>
                                        )}
                                    </div>

                                    {/* CTA button */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!isActive) {
                                                setIsAlaCarteMode(false)
                                                onPlanSelect(plan)
                                            }
                                        }}
                                        className={clsx(
                                            'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150',
                                            isActive
                                                ? 'bg-primary-600 dark:bg-primary-500 text-white hover:bg-primary-700 shadow-sm'
                                                : 'border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                                        )}
                                    >
                                        {isActive ? (
                                            <>
                                                {t(
                                                    'motor.plans.applyCustomize',
                                                    'Apply & Customize'
                                                )}
                                                <ArrowRight className="w-4 h-4" />
                                            </>
                                        ) : (
                                            t(
                                                'motor.plans.selectPackage',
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

            {/* À la carte option */}
            <div>
                <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        {t('motor.plans.or', 'or')}
                    </span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (!isAlaCarteActive) {
                            setIsAlaCarteMode(true)
                            onAlaCarteSelect?.()
                        }
                    }}
                    className={clsx(
                        'w-full flex items-center justify-between px-5 py-4 rounded-xl border-2 transition-all duration-200 text-left',
                        isAlaCarteActive
                            ? 'border-primary-500 dark:border-primary-400 bg-primary-50/30 dark:bg-primary-950/20'
                            : 'border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    )}
                >
                    <div className="flex items-center gap-3">
                        <SlidersHorizontal
                            className={clsx(
                                'w-5 h-5 shrink-0',
                                isAlaCarteActive
                                    ? 'text-primary-500 dark:text-primary-400'
                                    : 'text-slate-400 dark:text-slate-500'
                            )}
                        />
                        <div>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                {t(
                                    'motor.plans.buildMyOwn',
                                    'Build My Own Coverage'
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {t(
                                    'motor.plans.buildMyOwnDesc',
                                    'Skip packages — choose exactly the covers you need'
                                )}
                            </p>
                        </div>
                    </div>
                    {isAlaCarteActive && (
                        <Check className="w-5 h-5 text-primary-500 dark:text-primary-400 shrink-0" />
                    )}
                </button>
            </div>
        </div>
    )
}

export { PlanSummaryCard }
