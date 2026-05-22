/**
 * ClaimKPICards
 * KPI summary cards for the motor claims workspace.
 */

import {
    AlertCircle,
    BarChart3,
    Clock,
    IndianRupee,
    Search,
} from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorClaimsKPI } from '../../types/motor.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimKPICardsProps {
    kpi: IMotorClaimsKPI
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimKPICards: React.FC<ClaimKPICardsProps> = ({ kpi }) => {
    const { t } = useTranslation()

    const cards = [
        {
            label: t('motor.claims.kpi.totalClaims', 'Total Claims'),
            value: String(kpi.totalClaims),
            icon: BarChart3,
            iconBg: 'bg-blue-100 dark:bg-blue-900/30',
            iconColor: 'text-blue-600 dark:text-blue-400',
        },
        {
            label: t('motor.claims.kpi.openClaims', 'Open Claims'),
            value: String(kpi.openClaims),
            icon: AlertCircle,
            iconBg: 'bg-amber-100 dark:bg-amber-900/30',
            iconColor: 'text-amber-600 dark:text-amber-400',
        },
        {
            label: t('motor.claims.kpi.underSurvey', 'Under Survey'),
            value: String(kpi.underSurvey),
            icon: Search,
            iconBg: 'bg-orange-100 dark:bg-orange-900/30',
            iconColor: 'text-orange-600 dark:text-orange-400',
        },
        {
            label: t('motor.claims.kpi.totalPaid', 'Total Paid'),
            value: formatCurrencyByCode(kpi.totalPaidAmount, 'INR', true, 0),
            icon: IndianRupee,
            iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
            iconColor: 'text-emerald-600 dark:text-emerald-400',
        },
        {
            label: t('motor.claims.kpi.avgSettlement', 'Avg. Settlement'),
            value: `${kpi.avgSettlementDays} days`,
            icon: Clock,
            iconBg: 'bg-slate-100 dark:bg-slate-700/50',
            iconColor: 'text-slate-600 dark:text-slate-400',
        },
    ]

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
            {cards.map((card) => {
                const Icon = card.icon
                return (
                    <div
                        key={card.label}
                        className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className={`p-2 rounded-lg ${card.iconBg}`}>
                                <Icon className={`w-4 h-4 ${card.iconColor}`} />
                            </div>
                        </div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {card.value}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {card.label}
                        </p>
                    </div>
                )
            })}
        </div>
    )
}
