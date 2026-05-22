import { CheckCircle, AlertTriangle, FileCheck } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IQuoteFinalizePanelProps {
    totalPremium: number
    totalSA: number
    totalLives: number
    occupationMix?: Record<string, number>
    aboveFCLCount?: number
    isSubmitting?: boolean
    onFinalize?: () => void
    isReadOnly?: boolean
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const QuoteFinalizePanel: React.FC<IQuoteFinalizePanelProps> = ({
    totalPremium,
    totalSA,
    totalLives,
    occupationMix,
    aboveFCLCount = 0,
    isSubmitting = false,
    onFinalize,
    isReadOnly = false,
}) => {
    const { t } = useTranslation()
    const hasAboveFCL = aboveFCLCount > 0

    return (
        <div className="rounded-lg border bg-card dark:bg-slate-800/50 p-5">
            <div className="flex items-center gap-2 mb-4">
                <FileCheck className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t('gtl.detail.finalize.title', 'Quote Summary')}
                </h3>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="rounded-md bg-gray-50 dark:bg-slate-700/50 p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.finalize.totalPremium', 'Total Premium')}
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {formatAmount(totalPremium)}
                    </p>
                </div>
                <div className="rounded-md bg-gray-50 dark:bg-slate-700/50 p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.finalize.totalSA', 'Total Sum Assured')}
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {formatAmount(totalSA)}
                    </p>
                </div>
                <div className="rounded-md bg-gray-50 dark:bg-slate-700/50 p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.finalize.totalLives', 'Total Lives')}
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {totalLives}
                    </p>
                </div>
                <div className="rounded-md bg-gray-50 dark:bg-slate-700/50 p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.finalize.ratePerMille', 'Rate / Mille')}
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {totalSA > 0
                            ? ((totalPremium / totalSA) * 1000).toFixed(2)
                            : '-'}
                    </p>
                </div>
            </div>

            {/* Occupation Mix */}
            {occupationMix && Object.keys(occupationMix).length > 0 && (
                <div className="mb-4">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        {t(
                            'gtl.detail.finalize.occupationMix',
                            'Occupation Mix'
                        )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(occupationMix).map(([cls, count]) => (
                            <span
                                key={cls}
                                className="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                            >
                                {cls}: {count}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Above-FCL Warning */}
            {hasAboveFCL && (
                <div className="flex items-start gap-2 p-3 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 mb-4">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        {t(
                            'gtl.detail.finalize.aboveFCLWarning',
                            '{{count}} member(s) exceed the Free Cover Limit. Medical evidence may be required before finalization.',
                            { count: aboveFCLCount }
                        )}
                    </p>
                </div>
            )}

            {/* Finalize Button */}
            {!isReadOnly && onFinalize && (
                <Button
                    variant="success"
                    icon={<CheckCircle />}
                    onClick={onFinalize}
                    loading={isSubmitting}
                    loadingText={t(
                        'gtl.detail.finalize.submitting',
                        'Submitting...'
                    )}
                    className="w-full!"
                >
                    {t('gtl.detail.finalize.submit', 'Finalize Quote')}
                </Button>
            )}
        </div>
    )
}
