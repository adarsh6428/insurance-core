/**
 * ClaimsRiskIndicators
 *
 * 4 risk indicator cards for Claims Analytics Dashboard:
 * Investigation Rate, Early Claims, Above FCL, Denials.
 * Color-coded severity: green <5%, amber 5-10%, red >10%.
 */
import { Search, Clock, Shield, XCircle } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIMS } from '../data/mockClaimsData'

// ============================================================================
// Types
// ============================================================================

interface IRiskCard {
    label: string
    count: number
    pct: number
    icon: React.ReactNode
    description: string
}

type Severity = 'green' | 'amber' | 'red'

// ============================================================================
// Severity helpers
// ============================================================================

function getSeverity(pct: number): Severity {
    if (pct < 5) return 'green'
    if (pct <= 10) return 'amber'
    return 'red'
}

const SEVERITY_STYLES: Record<
    Severity,
    { bg: string; border: string; icon: string; text: string; badge: string }
> = {
    green: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/10',
        border: 'border-emerald-200/60 dark:border-emerald-700/40',
        icon: 'text-emerald-500 dark:text-emerald-400',
        text: 'text-emerald-700 dark:text-emerald-400',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    amber: {
        bg: 'bg-amber-50 dark:bg-amber-900/10',
        border: 'border-amber-200/60 dark:border-amber-700/40',
        icon: 'text-amber-500 dark:text-amber-400',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    red: {
        bg: 'bg-red-50 dark:bg-red-900/10',
        border: 'border-red-200/60 dark:border-red-700/40',
        icon: 'text-red-500 dark:text-red-400',
        text: 'text-red-700 dark:text-red-400',
        badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsRiskIndicators: React.FC = () => {
    const { t } = useTranslation()

    const indicators: IRiskCard[] = useMemo(() => {
        const total = MOCK_GTL_CLAIMS.length

        // Investigation: claims under investigation
        const investigationCount = MOCK_GTL_CLAIMS.filter(
            (c) => c.status === 'INVESTIGATION'
        ).length

        // Early claims: filed within 1 year of policy inception (simulate: age < 30)
        const earlyClaimCount = MOCK_GTL_CLAIMS.filter((c) => c.age < 30).length

        // Above FCL: claimed amount > 50L
        const FCL_THRESHOLD = 5_000_000
        const aboveFCLCount = MOCK_GTL_CLAIMS.filter(
            (c) => c.claimedAmount > FCL_THRESHOLD
        ).length

        // Denials
        const denialCount = MOCK_GTL_CLAIMS.filter(
            (c) => c.status === 'DENIED'
        ).length

        return [
            {
                label: t(
                    'gtl.claimsAnalytics.risk.investigation',
                    'Investigation Rate'
                ),
                count: investigationCount,
                pct: total > 0 ? (investigationCount / total) * 100 : 0,
                icon: <Search className="w-5 h-5" />,
                description: t(
                    'gtl.claimsAnalytics.risk.investigationDesc',
                    'Claims referred for detailed investigation'
                ),
            },
            {
                label: t(
                    'gtl.claimsAnalytics.risk.earlyClaims',
                    'Early Claims'
                ),
                count: earlyClaimCount,
                pct: total > 0 ? (earlyClaimCount / total) * 100 : 0,
                icon: <Clock className="w-5 h-5" />,
                description: t(
                    'gtl.claimsAnalytics.risk.earlyClaimsDesc',
                    'Claims within first policy year'
                ),
            },
            {
                label: t('gtl.claimsAnalytics.risk.aboveFCL', 'Above FCL'),
                count: aboveFCLCount,
                pct: total > 0 ? (aboveFCLCount / total) * 100 : 0,
                icon: <Shield className="w-5 h-5" />,
                description: t(
                    'gtl.claimsAnalytics.risk.aboveFCLDesc',
                    'Claims exceeding Free Cover Limit'
                ),
            },
            {
                label: t('gtl.claimsAnalytics.risk.denials', 'Denial Rate'),
                count: denialCount,
                pct: total > 0 ? (denialCount / total) * 100 : 0,
                icon: <XCircle className="w-5 h-5" />,
                description: t(
                    'gtl.claimsAnalytics.risk.denialsDesc',
                    'Claims denied or rejected'
                ),
            },
        ]
    }, [t])

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {indicators.map((card) => {
                const severity = getSeverity(card.pct)
                const styles = SEVERITY_STYLES[severity]
                return (
                    <div
                        key={card.label}
                        className={`rounded-xl border p-4 ${styles.bg} ${styles.border}`}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className={styles.icon}>{card.icon}</span>
                            <span
                                className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${styles.badge}`}
                            >
                                {card.pct.toFixed(1)}%
                            </span>
                        </div>
                        <div className="mb-1">
                            <span
                                className={`text-2xl font-bold tabular-nums ${styles.text}`}
                            >
                                {card.count}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                                / {MOCK_GTL_CLAIMS.length}
                            </span>
                        </div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
                            {card.label}
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {card.description}
                        </p>
                    </div>
                )
            })}
        </div>
    )
}
