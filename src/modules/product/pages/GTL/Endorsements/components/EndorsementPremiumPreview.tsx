/**
 * EndorsementPremiumPreview - Pro-rata premium impact display for GTL endorsements
 * Shows original vs adjusted premium, debit/credit, GST impact, and per-member breakdown
 */
import { clsx } from 'clsx'
import {
    TrendingUp,
    TrendingDown,
    Minus,
    Calculator,
    Users,
} from 'lucide-react'
import React from 'react'

import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLEndorsementPremiumImpact } from '../../services/gtlEndorsementService'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementPremiumPreviewProps {
    premiumImpact: IGTLEndorsementPremiumImpact | null
    isLoading?: boolean
    className?: string
}

// ============================================================================
// Helpers
// ============================================================================

function getImpactIcon(netImpact: number): React.ElementType {
    if (netImpact > 0) return TrendingUp
    if (netImpact < 0) return TrendingDown
    return Minus
}

function getImpactColor(netImpact: number): string {
    if (netImpact > 0) return 'text-rose-600 dark:text-rose-400'
    if (netImpact < 0) return 'text-emerald-600 dark:text-emerald-400'
    return 'text-gray-600 dark:text-gray-400'
}

function getImpactBgColor(netImpact: number): string {
    if (netImpact > 0)
        return 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
    if (netImpact < 0)
        return 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
    return 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
}

// ============================================================================
// Sub-components
// ============================================================================

const PremiumRow: React.FC<{
    label: string
    value: number
    highlight?: boolean
    className?: string
}> = ({ label, value, highlight = false, className }) => (
    <div
        className={clsx(
            'flex items-center justify-between py-2',
            highlight && 'font-semibold',
            className
        )}
    >
        <span className="text-sm text-gray-600 dark:text-gray-400">
            {label}
        </span>
        <span
            className={clsx(
                'text-sm tabular-nums',
                highlight
                    ? 'text-gray-900 dark:text-gray-100 font-semibold'
                    : 'text-gray-700 dark:text-gray-300'
            )}
        >
            {formatAmount(value)}
        </span>
    </div>
)

const EmptyState: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center py-10 text-center">
            <Calculator className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
                {t(
                    'gtl.endorsement.noPremiumData',
                    'Premium impact will be shown after calculation'
                )}
            </p>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementPremiumPreview: React.FC<
    IEndorsementPremiumPreviewProps
> = ({ premiumImpact, isLoading = false, className }) => {
    const { t } = useTranslation()

    if (isLoading) {
        return <SectionLoader size="sm" padding="md" />
    }

    if (!premiumImpact) {
        return <EmptyState />
    }

    const ImpactIcon = getImpactIcon(premiumImpact.netImpact)
    const impactColor = getImpactColor(premiumImpact.netImpact)
    const impactBg = getImpactBgColor(premiumImpact.netImpact)
    const impactLabel =
        premiumImpact.netImpact > 0
            ? t(
                  'gtl.endorsement.additionalPremium',
                  'Additional Premium (Debit)'
              )
            : premiumImpact.netImpact < 0
              ? t('gtl.endorsement.refundPremium', 'Premium Refund (Credit)')
              : t('gtl.endorsement.noChange', 'No Premium Change')

    return (
        <div className={clsx('space-y-4', className)}>
            {/* Net Impact Card */}
            <div className={clsx('rounded-xl border p-4', impactBg)}>
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-lg flex items-center justify-center',
                            impactBg
                        )}
                    >
                        <ImpactIcon className={clsx('w-5 h-5', impactColor)} />
                    </div>
                    <div className="flex-1">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {impactLabel}
                        </p>
                        <p
                            className={clsx(
                                'text-xl font-bold tabular-nums',
                                impactColor
                            )}
                        >
                            {premiumImpact.netImpact > 0 ? '+' : ''}
                            {formatAmount(premiumImpact.netImpact)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Premium Breakdown */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                    {t('gtl.endorsement.premiumBreakdown', 'Premium Breakdown')}
                </h4>

                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    <PremiumRow
                        label={t(
                            'gtl.endorsement.originalPremium',
                            'Original Premium'
                        )}
                        value={premiumImpact.originalPremium}
                    />
                    <PremiumRow
                        label={t(
                            'gtl.endorsement.adjustedPremium',
                            'Adjusted Premium'
                        )}
                        value={premiumImpact.adjustedPremium}
                    />
                    <div className="flex items-center justify-between py-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                            {t('gtl.endorsement.proRataDays', 'Pro-rata Days')}
                        </span>
                        <span className="text-sm text-gray-700 dark:text-gray-300 tabular-nums">
                            {premiumImpact.proRataDays} /{' '}
                            {premiumImpact.totalDays}
                        </span>
                    </div>
                    {premiumImpact.debitAmount > 0 && (
                        <PremiumRow
                            label={t(
                                'gtl.endorsement.debitAmount',
                                'Debit Amount'
                            )}
                            value={premiumImpact.debitAmount}
                        />
                    )}
                    {premiumImpact.creditAmount > 0 && (
                        <PremiumRow
                            label={t(
                                'gtl.endorsement.creditAmount',
                                'Credit Amount'
                            )}
                            value={premiumImpact.creditAmount}
                        />
                    )}
                    <PremiumRow
                        label={t('gtl.endorsement.gstImpact', 'GST Impact')}
                        value={premiumImpact.gstImpact}
                    />
                    <PremiumRow
                        label={t(
                            'gtl.endorsement.netImpactTotal',
                            'Net Impact (incl. GST)'
                        )}
                        value={
                            premiumImpact.netImpact + premiumImpact.gstImpact
                        }
                        highlight
                    />
                </div>
            </div>

            {/* Per-Member Breakdown */}
            {premiumImpact.memberWisePremium.length > 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {t(
                                'gtl.endorsement.memberBreakdown',
                                'Per-Member Premium Breakdown'
                            )}
                        </h4>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-slate-700">
                                    <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                        {t('common.serialNo', '#')}
                                    </th>
                                    <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                        {t('gtl.endorsement.action', 'Action')}
                                    </th>
                                    <th className="text-right py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.endorsement.proRataPremium',
                                            'Pro-rata Premium'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                {premiumImpact.memberWisePremium.map((mp) => (
                                    <tr key={mp.serialNo}>
                                        <td className="py-2 text-gray-700 dark:text-gray-300">
                                            {mp.serialNo}
                                        </td>
                                        <td className="py-2">
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                                                    mp.action === 'ADD'
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                        : mp.action === 'DELETE'
                                                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                )}
                                            >
                                                {mp.action}
                                            </span>
                                        </td>
                                        <td className="py-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                                            {formatAmount(mp.proRataPremium)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
