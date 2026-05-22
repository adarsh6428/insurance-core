/**
 * GTLSummaryBanner - Summary banner at top of GTL Quote Wizard
 *
 * Shows: quotation group ID, company name, total plans, total lives,
 * total SA, total premium. Compact horizontal layout.
 * Mirrors GHI GHISummaryBanner pattern adapted for GTL domain.
 */
import { Users, Shield, FileText, BarChart3, Layers } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import type { IGTLPlanVariant } from '../../types/gtl.types'

interface IGTLSummaryBannerProps {
    quotationGroupId: string
    companyName?: string
    planVariants: IGTLPlanVariant[]
}

export const GTLSummaryBanner: React.FC<IGTLSummaryBannerProps> = ({
    quotationGroupId,
    companyName,
    planVariants,
}) => {
    const { t } = useTranslation()

    const summary = useMemo(() => {
        const totalPlans = planVariants.length
        let totalLives = 0
        let totalSA = 0
        let totalPremium = 0

        for (const plan of planVariants) {
            const demo = plan.planDemography || []
            const planLives = demo.reduce((sum, r) => sum + r.countOfMembers, 0)
            const planSA = demo.reduce(
                (sum, r) => sum + r.sumAssured * r.countOfMembers,
                0
            )
            totalLives += planLives
            totalSA += planSA
            if (plan.premiumData) {
                totalPremium += plan.premiumData.finalPremium
            }
        }

        return { totalPlans, totalLives, totalSA, totalPremium }
    }, [planVariants])

    const stats = [
        {
            label: t('gtl.wizard.summary.plans', 'Plans'),
            value: String(summary.totalPlans),
            icon: Layers,
        },
        {
            label: t('gtl.wizard.summary.totalLives', 'Total Lives'),
            value: String(summary.totalLives),
            icon: Users,
        },
        {
            label: t('gtl.wizard.summary.totalSA', 'Total SA'),
            value: summary.totalSA > 0 ? formatAmount(summary.totalSA) : '-',
            icon: Shield,
        },
        {
            label: t('gtl.wizard.summary.totalPremium', 'Total Premium'),
            value:
                summary.totalPremium > 0
                    ? formatAmount(summary.totalPremium)
                    : '-',
            icon: BarChart3,
        },
    ]

    return (
        <div className="bg-gradient-to-r from-primary-50 to-primary-100 dark:from-slate-800 dark:to-slate-750 rounded-xl border border-primary-200 dark:border-slate-600 p-4">
            <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <h3 className="text-sm font-semibold text-primary-800 dark:text-primary-300">
                    {t('gtl.wizard.summary.title', 'GTL Quote Summary')}
                </h3>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono ml-auto">
                    {quotationGroupId}
                </span>
            </div>

            {companyName && (
                <div className="flex items-center gap-1.5 mb-3 text-xs text-gray-600 dark:text-gray-400">
                    <FileText className="w-3.5 h-3.5" />
                    {companyName}
                </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {stats.map((stat) => (
                    <div key={stat.label} className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <stat.icon className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
                                {stat.label}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                {stat.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

GTLSummaryBanner.displayName = 'GTLSummaryBanner'
