/**
 * RenewalPolicyCard - Individual policy card for the renewal dashboard
 *
 * Shows company name, policy number, plan name, lives, premium,
 * expiry date, days-to-expiry badge, and "Create Renewal" button.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Users, Calendar, FileText, ArrowRight } from 'lucide-react'
import { formatAmount, formatDate } from '@/utils/formatters'
import type { IRenewalCandidate } from '../../services/ghiRenewalService'

// ============================================================================
// Types
// ============================================================================

interface IRenewalPolicyCardProps {
    policy: IRenewalCandidate
    onCreateRenewal: (policyId: string) => void
}

// ============================================================================
// Helpers
// ============================================================================

function getUrgencyStyles(daysToExpiry: number): {
    badgeBg: string
    badgeText: string
    borderColor: string
} {
    if (daysToExpiry <= 30) {
        return {
            badgeBg: 'bg-red-100 dark:bg-red-900/30',
            badgeText: 'text-red-700 dark:text-red-400',
            borderColor: 'border-l-red-500',
        }
    }
    if (daysToExpiry <= 60) {
        return {
            badgeBg: 'bg-amber-100 dark:bg-amber-900/30',
            badgeText: 'text-amber-700 dark:text-amber-400',
            borderColor: 'border-l-amber-500',
        }
    }
    return {
        badgeBg: 'bg-blue-100 dark:bg-blue-900/30',
        badgeText: 'text-blue-700 dark:text-blue-400',
        borderColor: 'border-l-blue-500',
    }
}

// ============================================================================
// Component
// ============================================================================

export const RenewalPolicyCard: React.FC<IRenewalPolicyCardProps> = ({
    policy,
    onCreateRenewal,
}) => {
    const { t } = useTranslation()
    const urgency = getUrgencyStyles(policy.daysToExpiry)

    return (
        <div
            className={`bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 border-l-4 ${urgency.borderColor} p-4 hover:shadow-md transition-shadow`}
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {policy.companyName}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {policy.policyNumber}
                    </p>
                </div>
                <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${urgency.badgeBg} ${urgency.badgeText} whitespace-nowrap ml-2`}
                >
                    {policy.daysToExpiry} {t('ghi.renewal.days', 'days')}
                </span>
            </div>

            {/* Plan name */}
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-3">
                {policy.planName}
            </p>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gray-400" />
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {t('ghi.renewal.lives', 'Lives')}
                        </p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {policy.totalLives}
                        </p>
                    </div>
                </div>
                <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('ghi.renewal.premium', 'Premium')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatAmount(policy.currentPremium)}
                    </p>
                </div>
            </div>

            {/* Expiry row */}
            <div className="flex items-center gap-1.5 mb-4 text-xs text-gray-500 dark:text-gray-400">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                    {t('ghi.renewal.expiresOn', 'Expires')}:{' '}
                    {formatDate(policy.expiryDate)}
                </span>
            </div>

            {/* ICR indicator */}
            <div className="flex items-center justify-between mb-3 text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                    {t('ghi.renewal.icr', 'ICR')}
                </span>
                <span
                    className={`font-medium ${
                        policy.icr > 100
                            ? 'text-red-600 dark:text-red-400'
                            : policy.icr > 80
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                >
                    {policy.icr}%
                </span>
            </div>

            {/* Action button */}
            <button
                type="button"
                onClick={() => onCreateRenewal(policy.policyId)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-lg transition-colors"
            >
                {t('ghi.renewal.createRenewal', 'Create Renewal Quote')}
                <ArrowRight className="h-4 w-4" />
            </button>
        </div>
    )
}
