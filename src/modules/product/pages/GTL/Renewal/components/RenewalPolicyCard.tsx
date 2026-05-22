/**
 * RenewalPolicyCard - Card showing a GTL policy up for renewal
 *
 * Displays policy number, company name, total lives, premium, expiry date,
 * urgency indicator (days to expiry), ICR badge, and action buttons.
 */
import {
    Users,
    Calendar,
    FileText,
    ArrowRight,
    Eye,
    Shield,
} from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IGTLRenewalCandidate } from '../../services/gtlRenewalService'

// ============================================================================
// Types
// ============================================================================

interface IRenewalPolicyCardProps {
    policy: IGTLRenewalCandidate
    onViewComparison: (policyId: string) => void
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
    if (daysToExpiry < 30) {
        return {
            badgeBg: 'bg-red-100 dark:bg-red-900/30',
            badgeText: 'text-red-700 dark:text-red-400',
            borderColor: 'border-l-red-500',
        }
    }
    if (daysToExpiry < 60) {
        return {
            badgeBg: 'bg-amber-100 dark:bg-amber-900/30',
            badgeText: 'text-amber-700 dark:text-amber-400',
            borderColor: 'border-l-amber-500',
        }
    }
    return {
        badgeBg: 'bg-emerald-100 dark:bg-emerald-900/30',
        badgeText: 'text-emerald-700 dark:text-emerald-400',
        borderColor: 'border-l-emerald-500',
    }
}

function getICRStyles(icr: number): { bg: string; text: string } {
    if (icr > 80) {
        return {
            bg: 'bg-red-100 dark:bg-red-900/30',
            text: 'text-red-700 dark:text-red-400',
        }
    }
    if (icr > 50) {
        return {
            bg: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-700 dark:text-amber-400',
        }
    }
    return {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-400',
    }
}

// ============================================================================
// Component
// ============================================================================

export const RenewalPolicyCard: React.FC<IRenewalPolicyCardProps> = ({
    policy,
    onViewComparison,
    onCreateRenewal,
}) => {
    const { t } = useTranslation()
    const urgency = getUrgencyStyles(policy.daysToExpiry)
    const icrStyle = getICRStyles(policy.icr)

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
                    {policy.daysToExpiry} {t('gtl.renewal.days', 'days')}
                </span>
            </div>

            {/* Plan name & SA type */}
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-1">
                {policy.planName}
            </p>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-3">
                {policy.saType} &middot; {policy.occupationMix}
            </p>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gray-400" />
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {t('gtl.renewal.lives', 'Lives')}
                        </p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {policy.totalLives.toLocaleString()}
                        </p>
                    </div>
                </div>
                <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.renewal.premium', 'Premium')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatAmount(policy.currentPremium)}
                    </p>
                </div>
            </div>

            {/* Expiry & ICR row */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                        {t('gtl.renewal.expiresOn', 'Expires')}:{' '}
                        {formatDate(policy.expiryDate)}
                    </span>
                </div>
                <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${icrStyle.bg} ${icrStyle.text}`}
                >
                    <Shield className="h-3 w-3" />
                    {t('gtl.renewal.icr', 'ICR')} {policy.icr}%
                </span>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<Eye />}
                    onClick={() => onViewComparison(policy.policyId)}
                    className="flex-1! text-indigo-700! dark:text-indigo-300! bg-indigo-50! dark:bg-indigo-900/30! hover:bg-indigo-100! dark:hover:bg-indigo-900/50!"
                >
                    {t('gtl.renewal.viewComparison', 'Compare')}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={() => onCreateRenewal(policy.policyId)}
                    className="flex-1! bg-indigo-600! hover:bg-indigo-700! dark:bg-indigo-500! dark:hover:bg-indigo-600!"
                >
                    {t('gtl.renewal.createRenewal', 'Renew')}
                </Button>
            </div>
        </div>
    )
}
