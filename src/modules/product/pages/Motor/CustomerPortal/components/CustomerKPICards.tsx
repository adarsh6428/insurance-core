import { AlertCircle, Calendar, IndianRupee, Shield } from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

// ============ TYPES ============

export interface ICustomerKPICardsProps {
    activePolicies: number
    openClaims: number
    nextRenewal: {
        policyNumber: string
        daysAway: number
        registrationNumber: string
    } | null
    totalPremiumPaid: number
}

// ============ COMPONENT ============

export const CustomerKPICards: React.FC<ICustomerKPICardsProps> = ({
    activePolicies,
    openClaims,
    nextRenewal,
    totalPremiumPaid,
}) => {
    const { t } = useTranslation()
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

    const renewalLabel =
        nextRenewal === null
            ? t('motor.customer.kpi.noRenewal', 'None due')
            : nextRenewal.daysAway <= 0
              ? t('motor.customer.kpi.overdue', 'Overdue')
              : `${nextRenewal.daysAway}d`

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Active Policies */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 flex-shrink-0">
                    <Shield className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {activePolicies}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t(
                            'motor.customer.kpi.activePolicies',
                            'Active Policies'
                        )}
                    </p>
                </div>
            </div>

            {/* Open Claims */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex-shrink-0">
                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {openClaims}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t('motor.customer.kpi.openClaims', 'Open Claims')}
                    </p>
                </div>
            </div>

            {/* Next Renewal */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex-shrink-0">
                    <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {renewalLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t('motor.customer.kpi.nextRenewal', 'Next Renewal')}
                    </p>
                    {nextRenewal && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[100px]">
                            {nextRenewal.registrationNumber}
                        </p>
                    )}
                </div>
            </div>

            {/* Total Premium Paid */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-900/20 flex-shrink-0">
                    <IndianRupee className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {fmt(totalPremiumPaid)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t(
                            'motor.customer.kpi.totalPremium',
                            'Total Premium Paid'
                        )}
                    </p>
                </div>
            </div>
        </div>
    )
}
