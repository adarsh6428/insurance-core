/**
 * CoverageBenefitList Component (GTL)
 *
 * Displays a list of covered riders/benefits with SA amounts,
 * enabled/disabled status, and expandable details.
 */
import {
    Check,
    X,
    ChevronDown,
    ChevronUp,
    Shield,
    Skull,
    HeartPulse,
    Brain,
    Umbrella,
} from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

// ============================================================================
// Types
// ============================================================================

interface IGTLRiderBenefit {
    code: string
    name: string
    sumAssured: number
    enabled: boolean
    details?: string[]
}

interface ICoverageBenefitListProps {
    benefits: IGTLRiderBenefit[]
    title: string
}

// ============================================================================
// Icon mapping
// ============================================================================

const RIDER_ICONS: Record<string, React.ReactNode> = {
    BASEGTL: <Shield className="h-4 w-4" />,
    ADB: <Skull className="h-4 w-4" />,
    ATPD: <HeartPulse className="h-4 w-4" />,
    CI: <Brain className="h-4 w-4" />,
    TI: <Umbrella className="h-4 w-4" />,
    WOP: <Shield className="h-4 w-4" />,
    SPOUSECOVER: <HeartPulse className="h-4 w-4" />,
    CHILDEDU: <Brain className="h-4 w-4" />,
}

const DEFAULT_ICON = <Shield className="h-4 w-4" />

// ============================================================================
// Single benefit item
// ============================================================================

const BenefitItem: React.FC<{ benefit: IGTLRiderBenefit }> = ({ benefit }) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const hasDetails = benefit.details && benefit.details.length > 0

    return (
        <div
            className={
                'rounded-lg border px-4 py-3 transition-colors ' +
                (benefit.enabled
                    ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                    : 'border-slate-100 bg-slate-50 dark:border-slate-700/50 dark:bg-slate-800/50')
            }
        >
            <div className="flex items-start gap-3">
                <div
                    className={
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ' +
                        (benefit.enabled
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500')
                    }
                >
                    {RIDER_ICONS[benefit.code] || DEFAULT_ICON}
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <p
                                className={
                                    'text-sm font-medium ' +
                                    (benefit.enabled
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-400 dark:text-slate-500')
                                }
                            >
                                {benefit.name}
                            </p>
                            {benefit.enabled ? (
                                <span className="flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                                    <Check className="h-3 w-3" />
                                    {t('gtl.coverage.active', 'Active')}
                                </span>
                            ) : (
                                <span className="flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                    <X className="h-3 w-3" />
                                    {t('gtl.coverage.inactive', 'N/A')}
                                </span>
                            )}
                        </div>

                        {hasDetails && (
                            <button
                                type="button"
                                onClick={() => setIsExpanded((prev) => !prev)}
                                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            >
                                {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}
                            </button>
                        )}
                    </div>

                    {benefit.enabled && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {t('gtl.coverage.sumAssured', 'Sum Assured')}:{' '}
                            {formatAmount(benefit.sumAssured)}
                        </p>
                    )}

                    {hasDetails && isExpanded && (
                        <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-slate-700">
                            {benefit.details?.map((detail, idx) => (
                                <li
                                    key={`${benefit.code}-detail-${idx}`}
                                    className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400"
                                >
                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    {detail}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const CoverageBenefitList: React.FC<ICoverageBenefitListProps> = ({
    benefits,
    title,
}) => {
    if (!benefits.length) return null

    return (
        <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {title}
            </h3>
            <div className="space-y-2">
                {benefits.map((benefit) => (
                    <BenefitItem key={benefit.code} benefit={benefit} />
                ))}
            </div>
        </div>
    )
}
