/**
 * PolicySummaryCards
 *
 * 4 stat cards: IDV, Total Premium, Policy Expiry, Open Claims
 */
import { Shield, IndianRupee, Calendar, AlertCircle } from 'lucide-react'
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

// ============================================================================
// Sub-component
// ============================================================================

const StatCard: React.FC<{
    icon: React.ReactNode
    label: string
    value: string
    subValue?: string
}> = ({ icon, label, value, subValue }) => (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="w-11 h-11 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center text-primary-600 dark:text-primary-400 flex-shrink-0">
            {icon}
        </div>
        <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {label}
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {value}
            </span>
            {subValue && (
                <span className="text-xs text-slate-400 dark:text-slate-500 truncate">
                    {subValue}
                </span>
            )}
        </div>
    </div>
)

// ============================================================================
// Helpers
// ============================================================================

function getDaysRemaining(endDate: string): number {
    const today = new Date()
    const end = new Date(endDate)
    const diff = end.getTime() - today.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// ============================================================================
// Component
// ============================================================================

interface IPolicySummaryCardsProps {
    idv: number
    totalPremium: number
    policyEndDate: string
    openClaims: number
}

export const PolicySummaryCards: React.FC<IPolicySummaryCardsProps> = ({
    idv,
    totalPremium,
    policyEndDate,
    openClaims,
}) => {
    const { t } = useTranslation()
    const daysRemaining = getDaysRemaining(policyEndDate)

    const expirySubValue =
        daysRemaining > 0
            ? `${daysRemaining} days remaining`
            : daysRemaining === 0
              ? 'Expires today'
              : `Expired ${Math.abs(daysRemaining)} days ago`

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
                icon={<Shield className="w-5 h-5" />}
                label={t('motor.policyDetail.idv', 'Insured Declared Value')}
                value={formatCurrency(idv)}
            />
            <StatCard
                icon={<IndianRupee className="w-5 h-5" />}
                label={t('motor.policyDetail.totalPremium', 'Total Premium')}
                value={formatCurrency(totalPremium)}
            />
            <StatCard
                icon={<Calendar className="w-5 h-5" />}
                label={t('motor.policyDetail.policyExpiry', 'Policy Expiry')}
                value={formatDate(policyEndDate)}
                subValue={expirySubValue}
            />
            <StatCard
                icon={<AlertCircle className="w-5 h-5" />}
                label={t('motor.policyDetail.openClaims', 'Open Claims')}
                value={String(openClaims)}
            />
        </div>
    )
}
