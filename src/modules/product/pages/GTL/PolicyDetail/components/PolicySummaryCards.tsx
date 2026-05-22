/**
 * PolicySummaryCards
 *
 * 4 stat cards: Lives, Total SA, Total Premium, Next Due Date
 */
import { Users, Shield, IndianRupee, Calendar } from 'lucide-react'
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Sub-component
// ============================================================================

const StatCard: React.FC<{
    icon: React.ReactNode
    label: string
    value: string | number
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
// Component
// ============================================================================

interface IPolicySummaryCardsProps {
    totalLives: number
    totalSA: number
    totalPremium: number
    nextDueDate: string
}

export const PolicySummaryCards: React.FC<IPolicySummaryCardsProps> = ({
    totalLives,
    totalSA,
    totalPremium,
    nextDueDate,
}) => {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
                icon={<Users className="w-5 h-5" />}
                label={t('gtl.policyDetail.lives', 'Total Lives')}
                value={totalLives}
            />
            <StatCard
                icon={<Shield className="w-5 h-5" />}
                label={t('gtl.policyDetail.totalSA', 'Total Sum Assured')}
                value={formatCurrency(totalSA)}
            />
            <StatCard
                icon={<IndianRupee className="w-5 h-5" />}
                label={t('gtl.policyDetail.totalPremium', 'Total Premium')}
                value={formatCurrency(totalPremium)}
            />
            <StatCard
                icon={<Calendar className="w-5 h-5" />}
                label={t('gtl.policyDetail.nextDue', 'Next Due Date')}
                value={nextDueDate}
            />
        </div>
    )
}
